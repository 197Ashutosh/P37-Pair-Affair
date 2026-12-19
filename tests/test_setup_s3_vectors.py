from unittest.mock import MagicMock, patch

import boto3
import pytest
from botocore.exceptions import ClientError

from infra import setup_s3_vectors


def client_error(code):
    return ClientError(
        {"Error": {"Code": code, "Message": "mock service response"}},
        "GetVectorResource",
    )


def verified_bucket():
    return {
        "vectorBucket": {
            "vectorBucketName": "pair-affair-vectors",
        }
    }


def verified_index():
    return {
        "index": {
            "indexName": "player-vibes",
            "dataType": "float32",
            "dimension": 1024,
            "distanceMetric": "cosine",
        }
    }


@pytest.fixture
def aws_client(monkeypatch):
    monkeypatch.delenv("AWS_REGION", raising=False)
    monkeypatch.delenv("S3_VECTOR_BUCKET", raising=False)
    monkeypatch.delenv("S3_VECTOR_INDEX", raising=False)
    client = MagicMock()
    with patch.object(boto3, "client", return_value=client) as client_factory:
        yield client, client_factory


def test_default_mode_verifies_existing_bucket_and_index(aws_client, capsys):
    client, client_factory = aws_client
    client.get_vector_bucket.return_value = verified_bucket()
    client.get_index.return_value = verified_index()

    result = setup_s3_vectors.main([])

    assert result == 0
    client_factory.assert_called_once_with("s3vectors", region_name="ap-south-1")
    client.get_vector_bucket.assert_called_once_with(
        vectorBucketName="pair-affair-vectors"
    )
    client.get_index.assert_called_once_with(
        vectorBucketName="pair-affair-vectors",
        indexName="player-vibes",
    )
    client.create_vector_bucket.assert_not_called()
    client.create_index.assert_not_called()
    assert "Vector index verified" in capsys.readouterr().out


def test_default_mode_reports_missing_bucket_without_creating(aws_client, capsys):
    client, _ = aws_client
    client.get_vector_bucket.side_effect = client_error("NotFoundException")

    result = setup_s3_vectors.main([])

    assert result == 1
    client.create_vector_bucket.assert_not_called()
    client.get_index.assert_not_called()
    assert "Vector bucket is missing" in capsys.readouterr().out


def test_create_mode_creates_only_missing_resources(aws_client):
    client, _ = aws_client
    client.get_vector_bucket.side_effect = [
        client_error("NotFoundException"),
        verified_bucket(),
    ]
    client.get_index.side_effect = [
        client_error("NotFoundException"),
        verified_index(),
    ]

    result = setup_s3_vectors.main(["--create"])

    assert result == 0
    client.create_vector_bucket.assert_called_once_with(
        vectorBucketName="pair-affair-vectors"
    )
    client.create_index.assert_called_once_with(
        vectorBucketName="pair-affair-vectors",
        indexName="player-vibes",
        dataType="float32",
        dimension=1024,
        distanceMetric="cosine",
    )


def test_mismatched_existing_index_is_reported_without_modification(
    aws_client, capsys
):
    client, _ = aws_client
    client.get_vector_bucket.return_value = verified_bucket()
    client.get_index.return_value = {
        "index": {
            "indexName": "player-vibes",
            "dataType": "float32",
            "dimension": 512,
            "distanceMetric": "cosine",
        }
    }

    result = setup_s3_vectors.main(["--create"])

    assert result == 2
    client.create_vector_bucket.assert_not_called()
    client.create_index.assert_not_called()
    assert "configuration mismatch" in capsys.readouterr().err


def test_non_not_found_aws_errors_are_reported_not_treated_as_missing(
    aws_client, capsys
):
    client, _ = aws_client
    client.get_vector_bucket.side_effect = client_error("AccessDeniedException")

    result = setup_s3_vectors.main(["--create"])

    assert result == 2
    client.create_vector_bucket.assert_not_called()
    assert "AccessDeniedException" in capsys.readouterr().err


def test_other_region_is_rejected(monkeypatch):
    monkeypatch.setenv("AWS_REGION", "us-east-1")
    with patch.object(boto3, "client") as client_factory:
        with pytest.raises(SystemExit) as error:
            setup_s3_vectors.main([])

    assert error.value.code == 2
    client_factory.assert_not_called()
