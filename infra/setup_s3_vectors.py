"""Verify or explicitly create the Pair Affair S3 Vectors resources."""

import argparse
import os
import sys

import boto3
from botocore.exceptions import ClientError


DEFAULT_REGION = "ap-south-1"
DEFAULT_BUCKET = "pair-affair-vectors"
DEFAULT_INDEX = "player-vibes"
EXPECTED_DATA_TYPE = "float32"
EXPECTED_DIMENSION = 1024
EXPECTED_DISTANCE_METRIC = "cosine"


def _error_code(error: ClientError) -> str:
    return error.response.get("Error", {}).get("Code", "")


def _get_or_create_bucket(client, bucket_name: str, create_missing: bool):
    try:
        response = client.get_vector_bucket(vectorBucketName=bucket_name)
        print(f"Vector bucket exists: {bucket_name}")
        return response["vectorBucket"]
    except ClientError as error:
        if _error_code(error) != "NotFoundException":
            raise

    if not create_missing:
        print(f"Vector bucket is missing: {bucket_name}")
        return None

    print(f"Creating vector bucket: {bucket_name}")
    try:
        client.create_vector_bucket(vectorBucketName=bucket_name)
    except ClientError as error:
        if _error_code(error) != "ConflictException":
            raise
        print(f"Vector bucket was created concurrently: {bucket_name}")

    response = client.get_vector_bucket(vectorBucketName=bucket_name)
    print(f"Vector bucket is ready: {bucket_name}")
    return response["vectorBucket"]


def _get_or_create_index(
    client,
    bucket_name: str,
    index_name: str,
    create_missing: bool,
) -> dict | None:
    try:
        response = client.get_index(
            vectorBucketName=bucket_name,
            indexName=index_name,
        )
        index = response["index"]
    except ClientError as error:
        if _error_code(error) != "NotFoundException":
            raise
        if not create_missing:
            print(f"Vector index is missing: {index_name}")
            return None

        print(f"Creating vector index: {index_name}")
        try:
            client.create_index(
                vectorBucketName=bucket_name,
                indexName=index_name,
                dataType=EXPECTED_DATA_TYPE,
                dimension=EXPECTED_DIMENSION,
                distanceMetric=EXPECTED_DISTANCE_METRIC,
            )
        except ClientError as create_error:
            if _error_code(create_error) != "ConflictException":
                raise
            print(f"Vector index was created concurrently: {index_name}")

        response = client.get_index(
            vectorBucketName=bucket_name,
            indexName=index_name,
        )
        index = response["index"]

    return index


def _verify_or_create(
    client,
    bucket_name: str,
    index_name: str,
    create_missing: bool,
) -> int:
    bucket = _get_or_create_bucket(client, bucket_name, create_missing)
    if bucket is None:
        return 1

    index = _get_or_create_index(
        client,
        bucket_name,
        index_name,
        create_missing,
    )
    if index is None:
        return 1

    actual = {
        "dataType": index.get("dataType"),
        "dimension": index.get("dimension"),
        "distanceMetric": index.get("distanceMetric"),
    }
    expected = {
        "dataType": EXPECTED_DATA_TYPE,
        "dimension": EXPECTED_DIMENSION,
        "distanceMetric": EXPECTED_DISTANCE_METRIC,
    }
    if actual != expected:
        print(
            f"Vector index configuration mismatch for {index_name}: "
            f"expected {expected}, found {actual}",
            file=sys.stderr,
        )
        return 2

    print(
        f"Vector index verified: {index_name} "
        f"({EXPECTED_DATA_TYPE}, {EXPECTED_DIMENSION}, "
        f"{EXPECTED_DISTANCE_METRIC})"
    )
    return 0


def main(argv: list[str] | None = None) -> int:
    """Verify resources by default; create missing resources only with --create."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--create",
        action="store_true",
        help="Create missing resources; existing resources are never modified.",
    )
    args = parser.parse_args(argv)

    region = os.getenv("AWS_REGION", DEFAULT_REGION)
    if region != DEFAULT_REGION:
        parser.error(f"AWS_REGION must be {DEFAULT_REGION}, not {region}")

    bucket_name = os.getenv("S3_VECTOR_BUCKET", DEFAULT_BUCKET)
    index_name = os.getenv("S3_VECTOR_INDEX", DEFAULT_INDEX)
    client = boto3.client("s3vectors", region_name=region)
    try:
        return _verify_or_create(
            client,
            bucket_name,
            index_name,
            create_missing=args.create,
        )
    except ClientError as error:
        code = _error_code(error) or "Unknown"
        message = error.response.get("Error", {}).get("Message", "AWS request failed")
        print(f"S3 Vectors request failed ({code}): {message}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
