import { CompletionView } from "./completion-view";

export default async function CompletePage({ params }: { params: Promise<{ podId: string }> }) {
  const { podId } = await params;
  return <CompletionView podId={podId} />;
}
