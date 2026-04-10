/**
 * detector.js - Heuristic-based field detection and classification.
 */

const FieldDetector = {
  // Classification categories and their associated keywords
  CATEGORIES: {
    NAME: "Name",
    EMAIL: "Email",
    PHONE: "Phone",
    SKILLS: "Skills",
    EXPERIENCE: "Experience",
    OPEN_ENDED: "Open-ended",
    UNKNOWN: "Other / Unknown"
  },

  KEYWORDS: {
    NAME: ["name", "firstname", "lastname", "full name", "user", "contact name", "fname", "lname"],
    EMAIL: ["email", "e-mail", "mail", "address"],
    PHONE: ["phone", "mobile", "tel", "contact", "number", "telephone", "cell", "mobile_no"],
    SKILLS: ["skills", "technologies", "languages", "expertise", "stack", "tools"],
    EXPERIENCE: ["experience", "years", "duration", "tenure", "work history", "yrs", "exp"],
    OPEN_ENDED: ["message", "bio", "summary", "description", "comment", "about", "feedback", "why", "background"]
  },

  /**
   * Classify a single DOM element.
   * @param {HTMLElement} element - The input, textarea, or select element.
   * @returns {string} The detected category.
   */
  classify(element) {
    const metadata = this.extractMetadata(element);
    const textToScan = [
      metadata.id,
      metadata.name,
      metadata.placeholder,
      metadata.labelText,
      metadata.nearbyText,
      metadata.autocomplete,
      metadata.ariaLabel
    ].filter(Boolean).map(s => s.toLowerCase());

    // Score each category
    const scores = {};
    for (const [category, keywords] of Object.entries(this.KEYWORDS)) {
      scores[category] = 0;
      for (const text of textToScan) {
        for (const keyword of keywords) {
          if (text.includes(keyword)) {
            // Priority scoring: id and name are more reliable
            if (text === metadata.id?.toLowerCase() || text === metadata.name?.toLowerCase()) {
              scores[category] += 3; // Boosted for exact match in ID/Name
            } else {
              scores[category] += 1;
            }
          }
        }
      }
    }

    // Special check for high-confidence type attributes
    if (element.type === 'email') scores.EMAIL += 10;
    if (element.type === 'tel') scores.PHONE += 10;
    
    // Type-based fallback for Textareas (often open-ended)
    if (element.tagName === 'TEXTAREA' && scores.OPEN_ENDED === 0) {
        scores.OPEN_ENDED += 0.5;
    }

    // Find the highest score
    let bestCategory = 'UNKNOWN';
    let maxScore = 0;

    for (const [category, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        bestCategory = category;
      }
    }

    // Threshold: If no good match was found, return Unknown
    if (maxScore < 0.5) return this.CATEGORIES.UNKNOWN;

    return this.CATEGORIES[bestCategory];
  },

  /**
   * Extract all relevant metadata for classification.
   */
  extractMetadata(element) {
    return {
      id: element.id || "",
      name: element.getAttribute("name") || "",
      placeholder: element.getAttribute("placeholder") || "",
      type: element.type || "",
      tagName: element.tagName,
      autocomplete: element.getAttribute("autocomplete") || "",
      ariaLabel: element.getAttribute("aria-label") || "",
      labelText: this.findLabelText(element),
      nearbyText: this.findNearbyText(element)
    };
  },

  /**
   * Find label text associated with the element.
   */
  findLabelText(element) {
    // 1. Check for <label for="id">
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label.innerText.trim();
    }

    // 2. Check for parent <label>
    const parentLabel = element.closest("label");
    if (parentLabel) return parentLabel.innerText.replace(element.value, "").trim();

    // 3. Check for preceding sibling <label>
    const prevSibling = element.previousElementSibling;
    if (prevSibling && prevSibling.tagName === "LABEL") {
      return prevSibling.innerText.trim();
    }

    // 4. Check for <label> as parent's first child
    const parent = element.parentElement;
    if (parent) {
      const label = parent.querySelector("label");
      if (label && label !== element) return label.innerText.trim();
    }

    // 5. Aria-labelledby
    const ariaLabelledBy = element.getAttribute("aria-labelledby");
    if (ariaLabelledBy) {
      const labelEl = document.getElementById(ariaLabelledBy);
      if (labelEl) return labelEl.innerText.trim();
    }

    return "";
  },

  /**
   * Scan nearby text (siblings or parent text).
   */
  findNearbyText(element) {
    const parent = element.parentElement;
    if (!parent) return "";

    // Just get the first bit of text from the parent container
    const text = parent.innerText || "";
    return text.substring(0, 150).trim();
  }
};
