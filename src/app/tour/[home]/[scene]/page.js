import { notFound } from "next/navigation";
import Tour from "@/components/tour/Tour";
import { getScene, HOMES, stillOf, titleOf } from "@/data/tour";

export const dynamicParams = false;
export const generateStaticParams = () => HOMES.flatMap(({ id, scenes }) => scenes.map((scene) => ({ home: id, scene: scene.id })));

export async function generateMetadata({ params }) {
  const { home, scene } = await params;
  const room = getScene(home, scene);
  if (!room) return {};
  return {
    title: titleOf(home, scene),
    description: `Stand in the ${room.name.toLowerCase()} of the ${home} home, look around, and walk through its doors.`,
    openGraph: { images: [stillOf(home, scene)] },
  };
}

export default async function TourPage({ params }) {
  const { home, scene } = await params;
  if (!getScene(home, scene)) notFound();
  return <Tour key="tour" home={home} scene={scene} />;
}
