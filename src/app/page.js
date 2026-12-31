import Footer from "@/components/Footer";
import About from "@/components/home/About";
import Communities from "@/components/home/Communities";
import Invitation from "@/components/home/Invitation";
import Story from "@/components/story/Story";

export default function HomePage() {
  return (
    <>
      <Story />
      <About />
      <Communities />
      <Invitation />
      <Footer />
    </>
  );
}
