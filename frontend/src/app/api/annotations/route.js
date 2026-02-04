export async function POST(request) {
  const body = await request.text();

  return Response.json(
    {
      status: "not-implemented",
      receivedBytes: body.length
    },
    { status: 501 }
  );
}
