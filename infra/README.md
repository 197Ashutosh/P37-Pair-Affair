# Infrastructure reconciliation notes

`template.yaml` describes the contract target state. It is not safe to create a
new stack directly in the manually provisioned PAIR AFFAIR account: the five
DynamoDB table names, both API names, and the `pair-affair-ws` Lambda function
are already recorded as existing resources. The template retains DynamoDB
tables and API/function resources on deletion or replacement, but retention
does not prevent a create-name collision.

Before any deployment, obtain read access and compare the live definitions with
this template. The read-only inspection attempted during this task could not
verify the live state: DynamoDB, API Gateway, and Lambda returned
`UnrecognizedClientException`, while S3 Vectors returned
`AccessDeniedException`. The known API IDs, route lists, Lambda settings, and
role permissions therefore remain unverified. CloudFormation resources inherit
the stack's region; this stack must be reconciled and operated in
`ap-south-1`.

Reconciliation plan:

1. Compare table key schemas, billing mode, and the Players GSI with the
   template. Import existing tables into CloudFormation only after confirming
   that resource import is supported for the resource type and all physical
   properties match. Preserve the existing data.
2. Compare the APIs, stages, routes, integrations, and Lambda permissions.
   The initial inventory lists `GET /health` and `POST /chat` on HTTP API and
   `$connect`, `$disconnect`, and `$default` on WebSocket API. Do not recreate
   existing route keys. Import supported existing API resources or keep them
   externally managed and attach only routes confirmed absent.
3. Confirm the current `pair-affair-ws` runtime, handler, code artifact, role,
   and environment before importing or replacing the function. The template's
   WebSocket handler is `backend.ws.handler.lambda_handler`; this must be
   reconciled with the deployed function before use.
4. Provide `ExistingHttpLambdaArn`, `WebSocketCodeBucket`, and
   `WebSocketCodeKey` only after Ashu confirms the HTTP Lambda integration and
   the WebSocket artifact is packaged. Never infer the HTTP handler from the
   current `backend/main.py` health placeholder.
5. If import is unsupported or the existing configuration differs, leave that
   resource outside the stack and use a separately reviewed reference-based
   integration. Do not delete/recreate resources to force a match.

No deploy, stack import, or resource mutation was performed for this task.

The WebSocket `$connect` route currently uses `AuthorizationType: NONE`.
`backend/ws/handler.py` checks the room/player database association and active
status but has no cryptographic token/session verification. Integrate and
review that authentication before treating WebSocket connections as secure.

## IAM review

The template's WebSocket role is limited to player reads, GSI queries, player
connection updates, API Gateway connection management, and Lambda log delivery.
The existing `PairAffairLambdaRole` could not be inspected, so its policies
cannot be confirmed. In particular, verify the existing HTTP Lambda's DynamoDB,
S3 Vectors, Bedrock (where used), and WebSocket permissions against its actual
code before changing any role.

The S3 Vectors script defaults to verification and only creates missing
resources with an explicit `--create`. It never modifies or deletes an
existing bucket, index, or vector.
