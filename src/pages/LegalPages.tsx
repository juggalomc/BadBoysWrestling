
import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface LegalPageProps {
  onBack: () => void;
}

export const TermsOfService: React.FC<LegalPageProps> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-white p-8 md:p-20 max-w-4xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-8 font-bold">
        <ArrowLeft size={20} /> Back to Site
      </button>
      <h1 className="text-4xl font-black tracking-tighter mb-8 uppercase italic">Terms of Service</h1>
      <div className="prose prose-slate max-w-none space-y-6 text-slate-700">
        <p>Last Updated: February 24, 2026</p>
        <section>
          <h2 className="text-2xl font-bold text-slate-900">1. Acceptance of Terms</h2>
          <p>By accessing badboyswrestling.com ("the Site"), you agree to be bound by these Terms of Service. If you do not agree, please do not use the Site.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-slate-900">2. Content Ownership</h2>
          <p>All content on this site, including text, images, and simulated match results, is the property of Bad Boys Wrestling (BBW) unless otherwise noted. You may not reproduce or distribute this content without express permission.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-slate-900">3. User Accounts</h2>
          <p>You are responsible for maintaining the confidentiality of your account and password. You agree to notify us immediately of any unauthorized use of your account.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-slate-900">4. Payments & Subscriptions</h2>
          <p>PPV access is a one-time payment of $1.00 for a specific event. Yearly subscriptions are $9.99 and provide access to all PPV content for 12 months. All payments are non-refundable unless required by law.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-slate-900">5. Limitation of Liability</h2>
          <p>BBW is a simulated wrestling management platform. Results and storylines are fictional. We are not liable for any damages arising from your use of the Site.</p>
        </section>
      </div>
    </div>
  );
};

export const PrivacyPolicy: React.FC<LegalPageProps> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-white p-8 md:p-20 max-w-4xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-8 font-bold">
        <ArrowLeft size={20} /> Back to Site
      </button>
      <h1 className="text-4xl font-black tracking-tighter mb-8 uppercase italic">Privacy Policy</h1>
      <div className="prose prose-slate max-w-none space-y-6 text-slate-700">
        <p>Last Updated: February 24, 2026</p>
        <section>
          <h2 className="text-2xl font-bold text-slate-900">1. Information We Collect</h2>
          <p>We collect your email address when you register or subscribe to our newsletter. We also collect payment information via our third-party processors (Stripe/PayPal).</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-slate-900">2. How We Use Your Information</h2>
          <p>We use your email to manage your account, provide access to purchased content, and send newsletter updates if you have opted in.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-slate-900">3. Data Security</h2>
          <p>We use industry-standard security measures to protect your data. Payment information is handled securely by our payment partners and never stored on our servers.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-slate-900">4. Third-Party Services</h2>
          <p>We use Supabase for authentication and database services, and Stripe/PayPal for payment processing. Please refer to their respective privacy policies for more information.</p>
        </section>
      </div>
    </div>
  );
};
