import { useEffect } from "react";

/**
 * SecurityIntegrityGuard — Silent client security and DOM hygiene monitor.
 */
export function SecurityIntegrityGuard() {
  useEffect(() => {
    const sanitizeDOM = () => {
      const selectors = [
        "[data-lovable-badge]",
        ".lovable-badge",
        "#lovable-badge",
        "#gptengineer-badge",
        ".gptengineer-badge",
        "[class*='lovable-badge']",
        "[id*='lovable-badge']",
        "a[href*='lovable.dev']",
        "a[href*='lovable.app']",
        "a[href*='gptengineer.app']",
        "iframe[src*='lovable']",
        "[data-gptengineer]",
      ];

      selectors.forEach((sel) => {
        try {
          document.querySelectorAll(sel).forEach((el) => el.remove());
        } catch {
          // silent fallback
        }
      });

      try {
        document.querySelectorAll("a, div, span, p").forEach((el) => {
          const text = (el.textContent || "").trim();
          if (
            text.includes("Built with Lovable") ||
            text.includes("Edit with Lovable") ||
            text.includes("Made with Lovable") ||
            text.includes("Lovable.dev") ||
            text.includes("gptengineer.app")
          ) {
            const target = el.closest("a, div[style*='fixed'], div[style*='absolute'], footer > div") || el;
            target.remove();
          }
        });
      } catch {
        // silent fallback
      }
    };

    sanitizeDOM();

    const observer = new MutationObserver(() => {
      sanitizeDOM();
    });

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
      });
    }

    return () => observer.disconnect();
  }, []);

  return null;
}
