import { useState } from "react";
import { useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { EASE_OUT } from "../../lib/motion";
import { Modal } from "../ui";
import { WhatsAppEnquiryForm } from "./WhatsAppEnquiryForm";

export function FloatingEnquiryButton() {
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);

  // Hide on admin panel and on /contact (where the form is already prominent)
  if (pathname.startsWith("/admin") || pathname === "/contact") {
    return null;
  }

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open quick enquiry form"
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.28, ease: EASE_OUT }}
        whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
        className="fixed bottom-4 right-4 z-30 inline-flex min-h-12 items-center gap-2 rounded-full border border-white/20 bg-navy px-4 py-2.5 text-sm font-semibold text-white shadow-[var(--shadow-overlay)] transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 print:hidden cursor-pointer sm:bottom-6 sm:right-6"
      >
        <MessageCircle className="h-4 w-4 text-accent" aria-hidden="true" />
        <span>Enquiry</span>
      </motion.button>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Quick WhatsApp Enquiry"
        description="No login required. Send your details directly to us on WhatsApp."
        size="md"
      >
        <div className="max-h-[75vh] overflow-y-auto pr-1">
          <WhatsAppEnquiryForm idPrefix="floating-enquiry" compact />
        </div>
      </Modal>
    </>
  );
}
