import Layout from '@/components/Layout';
import HeroSection from '@/components/HeroSection';
import HowItWorks from '@/components/HowItWorks';
import FeatureCards from '@/components/FeatureCards';
import AboutSection from '@/components/AboutSection';
import CTASection from '@/components/CTASection';

const Index = () => {
  return (
    <Layout>
      <HeroSection />
      <HowItWorks />
      <FeatureCards />
      <AboutSection />
      <CTASection />
    </Layout>
  );
};

export default Index;
