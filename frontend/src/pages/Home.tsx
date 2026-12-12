import Hero from "../components/Hero/Hero";
import PlatformFeatures from "../components/PlatformFeatures/PlatformFeatures.tsx";
import Explore from "../components/ExploreSection/ExploreSection";
import Community from "../components/CommunitySection/CommunitySection";
import Testimonial from "../components/Testimonial/Testimonial";
import Footer from "../components/Footer/Footer";

function Home() {
  return (
    <>
      <Hero />
      <PlatformFeatures />
      <Explore />
      <Community />
      <Testimonial />
      <Footer />
    </>
  );
}

export default Home;