import { notFound } from "next/navigation";
import Explorer from "@/components/explorer/Explorer";
import { FLOORS, getFloor } from "@/data/residence";

export const dynamicParams = false;
export const generateStaticParams = () => FLOORS.map(({ id }) => ({ floor: id }));

export async function generateMetadata({ params }) {
  const floor = getFloor((await params).floor);
  return floor ? { title: `${floor.name}, Villa 07`, description: floor.summary } : {};
}

export default async function FloorPage({ params }) {
  const floor = getFloor((await params).floor);
  if (!floor) notFound();
  return <Explorer key="explorer" floor={floor} />;
}
