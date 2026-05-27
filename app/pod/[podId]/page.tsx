import { PodRoom } from "./pod-room";

export default async function PodPage({ params }: { params: Promise<{ podId: string }> }) {
  const { podId } = await params;
  return <PodRoom podId={podId} />;
}
