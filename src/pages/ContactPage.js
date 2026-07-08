/**
 * src/pages/ContactPage.js
 * Contact page.
 * Responsibilities:
 * - load labels/placeholders from `contact.txt`
 * - build encoded `mailto:` subject/body on submit
 * - render interactive logo model on the side
 */
import React, { useState, Suspense, useRef, useEffect } from 'react';
import WindowPage from '../components/WindowPage';
import '../css/ContactPage.css';
import '../css/Buttons.css';
import ModelViewer from '../components/ModelViewer';
import Button from '../components/Buttons';
import { resolveTxtValue, loadJson } from '../config/runtimeConfig';

const ContactPage = () => {
  // Controls logo auto-rotation while dragging.
  const [autoSpin, setAutoSpin] = useState(true);
  // User-entered suffix appended to fixed subject prefix from txt.
  const [subjectSuffix, setSubjectSuffix] = useState('');
  // Runtime content object from txt.
  const [contactTexts, setContactTexts] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  // Uncontrolled input refs (read values on submit).
  const nameRef = useRef();
  const phoneRef = useRef();
  const messageRef = useRef();
  // Submit button sits outside <form> in layout, so use a form ref to submit it programmatically.
  const formRef = useRef();

  const loadingText = resolveTxtValue('links.txt', 'ui.contactPage.loading', '');
  const errorText = resolveTxtValue('links.txt', 'ui.contactPage.error', '');

  useEffect(() => {
    // Load content once on mount.
    let cancelled = false;

    const fetchData = async () => {
      const data = await loadJson('contact.txt');
      if (cancelled) return;

      setContactTexts(data);
      setIsLoading(false);
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <WindowPage noPadding={true}>
        <div>{loadingText}</div>
      </WindowPage>
    );
  }

  if (!contactTexts) {
    return (
      <WindowPage noPadding={true}>
        <div>{errorText}</div>
      </WindowPage>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    const name = nameRef.current.value;
    const phone = phoneRef.current.value;
    const message = messageRef.current.value;

    // Subject prefix is fixed by config; user controls only the suffix.
    const subject = encodeURIComponent(contactTexts.fixedSubjectPrefix + subjectSuffix);

    let body = `${contactTexts.labels.name}: ${name}\n\n${contactTexts.labels.message}:\n${message}`;
    if (phone) {
      body = `${contactTexts.labels.phone}: ${phone}\n\n${body}`;
    }

    // Mail client handoff (Outlook or default mail app).
    window.location.href = `mailto:${contactTexts.emailRecipient}?subject=${subject}&body=${encodeURIComponent(body)}`;
  };

  const logoModelUrl = contactTexts.logoModelUrl || resolveTxtValue('links.txt', 'assets.models.yated_logo', '');

  return (
    <WindowPage noPadding={true}>
      {/* `contact-content-v2` enables the aligned header/fields/model/bottom desktop layout. */}
      <div className="contact-content contact-content-v2">
        <div className="form-container">
          <div className="contact-header">
            <h1>{contactTexts.title}</h1>
            <p>{contactTexts.description}</p>
          </div>

          <form className="contact-form" onSubmit={handleSubmit} ref={formRef}>
            <div className="form-fields-section">
              <div className="input-block">
                <label htmlFor="name">{contactTexts.labels.name}</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  ref={nameRef}
                  placeholder={contactTexts.placeholders.name}
                />
              </div>

              <div className="input-block">
                <label htmlFor="phone">{contactTexts.labels.phone}</label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  ref={phoneRef}
                  placeholder={contactTexts.placeholders.phone}
                />
              </div>

              <div className="input-block">
                <label htmlFor="subject-message">{contactTexts.labels.subject}</label>
                <input
                  type="text"
                  id="subject-message"
                  name="subject-message"
                  required
                  value={subjectSuffix}
                  onChange={(e) => setSubjectSuffix(e.target.value)}
                  placeholder={contactTexts.placeholders.subject}
                  onFocus={(e) => {
                    setTimeout(() => {
                      e.target.setSelectionRange(e.target.value.length, e.target.value.length);
                    }, 0);
                  }}
                />
              </div>

              <div className="input-block message-block">
                <label htmlFor="message">{contactTexts.labels.message}</label>
                <textarea
                  id="message"
                  name="message"
                  rows="5"
                  required
                  ref={messageRef}
                  placeholder={contactTexts.placeholders.message}
                />
              </div>
            </div>
          </form>

          {/* Bottom section stays outside the form to keep a fixed vertical structure. */}
          <div className="form-bottom-section">
            <div className="input-block">
              <Button
                variant="main"
                as="button"
                type="button"
                onClick={() => formRef.current?.requestSubmit()}
              >
                {contactTexts.buttons.submit}
              </Button>
            </div>

            <div className="credits-section">{contactTexts.credit}</div>
          </div>
        </div>

        <div className="model-column-contact">
          <div className="model-container-contact">
            <Suspense fallback={<div className="loading">{contactTexts.loadingModel}</div>}>
              <ModelViewer
                modelUrl={logoModelUrl}
                // zoomOut controls camera distance (larger value = farther camera).
                zoomOut={4.2}
                autoSpin={autoSpin}
                controls={true}
                isLogo={true}
                onDragStart={() => setAutoSpin(false)}
                onDragEnd={() => setAutoSpin(true)}
              />
            </Suspense>
          </div>
        </div>
      </div>
    </WindowPage>
  );
};

export default ContactPage;

