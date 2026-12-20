import { useEffect } from 'react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import './TermsAndConditionsPage.css'

export default function TermsAndConditionsPage() {
  useEffect(() => {
    const previous = document.title
    document.title = 'Terms and Conditions | CertiCheck'
    window.scrollTo(0, 0)
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <div className="terms-page">
      <Navbar basePath="/" />

      <main>
        <header className="terms-hero">
          <div className="container terms-hero-inner">
            <span className="terms-eyebrow">CertiCheck</span>
            <h1>Terms and Conditions</h1>
            <p>
              Please read these terms carefully before using CertiCheck. They explain how the
              certificate screening service may be used and its important limitations.
            </p>
          </div>
        </header>

        <div className="container terms-content">
          <article className="terms-document" aria-label="CertiCheck Terms and Conditions">
            <section className="terms-section">
              <h2>1. Introduction and Acceptance of Terms</h2>
              <p>
                These Terms and Conditions apply to your access to and use of CertiCheck. By
                accessing or using the service, or by creating an account, you agree to these terms.
                If you do not agree, do not use CertiCheck.
              </p>
            </section>

            <section className="terms-section">
              <h2>2. About CertiCheck</h2>
              <p>
                CertiCheck provides AI-assisted tools to help users screen certificates, review
                extracted information and identify possible document
                irregularities. CertiCheck is a screening aid; it does not issue certificates or
                replace verification by the organization that issued a certificate.
              </p>
              <p>
                CertiCheck is not officially affiliated with, endorsed by, or acting on behalf of
                NPTEL.
              </p>
            </section>

            <section className="terms-section">
              <h2>3. User Account and Registration</h2>
              <p>
                You are responsible for providing accurate registration information, keeping your
                account credentials confidential, and activity carried out through your account.
                Notify the service operator if you believe your account has been accessed without
                authorization. You must be legally able to agree to these terms to use the service.
              </p>
            </section>

            <section className="terms-section">
              <h2>4. User Responsibilities</h2>
              <p>
                Use CertiCheck lawfully and provide information that you are entitled to submit.
                You are responsible for reviewing screening results, deciding what action to take,
                and independently confirming important certificate details with the relevant issuer
                where appropriate.
              </p>
            </section>

            <section className="terms-section">
              <h2>5. Certificate Upload and Processing</h2>
              <p>
                You must have the rights, permission, or other lawful authorization needed to
                upload each certificate and its contents. By submitting a certificate, you request
                that CertiCheck process it to provide the screening features available in the
                service. Do not upload documents or personal information that you are not
                authorized to share.
              </p>
            </section>

            <section className="terms-section">
              <h2>6. AI-Based Certificate Screening</h2>
              <p>
                CertiCheck may use automated and AI-assisted techniques to extract text, examine
                document features and identify patterns that may warrant review.
                These techniques can make mistakes, may not recognize every format, and may produce
                incomplete or incorrect findings. Results are provided to support human review, not
                as a substitute for it.
              </p>
            </section>

            <section className="terms-section">
              <h2>7. Accuracy and Limitations of Results</h2>
              <p>
                CertiCheck does not guarantee that every certificate will be correctly classified
                as genuine or fake, or that every alteration, inconsistency, or other issue will be
                detected. A screening result is not proof of authenticity or fraud and is not a
                legal, academic, employment, or institutional decision. Verify certificates through
                the issuer or another appropriate authoritative source before relying on them.
              </p>
            </section>

            <section className="terms-section">
              <h2>8. Fake Detection Score and Risk Assessment</h2>
              <p>
                Any suspiciousness, fake-detection, or risk score shown by CertiCheck is an
                assessment indicator generated from available signals. It is not a probability,
                definitive finding, or final legal or institutional decision unless the service
                expressly explains otherwise. Do not reject a person, certificate, or application
                solely on the basis of a score.
              </p>
            </section>

            <section className="terms-section">
              <h2>9. Data Privacy and Security</h2>
              <p>
                Information submitted to CertiCheck may be processed as needed to provide the
                service. How information is handled may also be described in privacy notices or
                settings presented with the service; review those materials before submitting
                sensitive information. These terms do not promise a particular data-retention or
                deletion period. No online service can guarantee absolute security.
              </p>
            </section>

            <section className="terms-section">
              <h2>10. Prohibited Activities</h2>
              <p>You must not use CertiCheck to:</p>
              <ul>
                <li>Upload certificates or personal information without the necessary authority.</li>
                <li>Break the law, infringe another person’s rights, or misrepresent results.</li>
                <li>Interfere with the service, attempt unauthorized access, or disrupt its operation.</li>
                <li>Present CertiCheck as an issuer, official verifier, or affiliated organization.</li>
              </ul>
            </section>

            <section className="terms-section">
              <h2>11. Intellectual Property</h2>
              <p>
                CertiCheck and its interface, branding, software, and related materials are
                protected by applicable intellectual-property laws. These terms do not transfer
                ownership of those materials to you. You retain any rights you have in documents
                you upload and authorize their processing only as needed to provide the screening
                service you request.
              </p>
            </section>

            <section className="terms-section">
              <h2>12. Limitation of Liability</h2>
              <p>
                To the extent permitted by applicable law, CertiCheck and its operators are not
                responsible for decisions made in reliance on screening results, undetected or
                incorrectly identified issues, or indirect losses arising from use of the service.
                Nothing in these terms excludes liability that cannot lawfully be excluded.
              </p>
            </section>

            <section className="terms-section">
              <h2>13. Service Availability and Changes</h2>
              <p>
                Features may change, be unavailable, or be interrupted, including for maintenance
                or technical reasons. We may update or discontinue parts of CertiCheck. We do not
                promise uninterrupted availability or that every feature will remain available.
              </p>
            </section>

            <section className="terms-section">
              <h2>14. Account Suspension or Termination</h2>
              <p>
                Access to CertiCheck may be suspended or terminated if these terms are violated,
                use creates a risk to the service or others, or access must be restricted for legal
                or operational reasons. You may stop using the service at any time. Any rights or
                obligations that by their nature should continue will remain in effect.
              </p>
            </section>

            <section className="terms-section">
              <h2>15. Changes to Terms</h2>
              <p>
                These terms may be updated from time to time. Updated terms will be made available
                on this page. Your continued use of CertiCheck after an update takes effect means
                you accept the revised terms. If you do not accept them, stop using the service.
              </p>
            </section>

            <section className="terms-section">
              <h2>16. Contact Information</h2>
              <p>
                Questions about these terms can be sent to the CertiCheck service operator at:{' '}
                <strong>[Contact email to be provided by CertiCheck]</strong>.
              </p>
            </section>
          </article>
          <a className="terms-back-link" href="/signup">
            Return to Sign Up
          </a>
        </div>
      </main>

      <Footer />
    </div>
  )
}
