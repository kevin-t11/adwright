import { Suspense } from "react";
import { UploadDrop } from "./upload-drop";

async function UploadLink({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <UploadDrop linkId={id} />;
}

export default function UploadLinkPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <Suspense>
        <UploadLink params={params} />
      </Suspense>
    </main>
  );
}
