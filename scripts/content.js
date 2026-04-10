/**
 * content.js - Engine for scanning, highlighting, and filling forms.
 */

const FormAssistant = {
  detectedFields: [],

  init() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      switch (request.action) {
        case "SCAN_PAGE":
          this.scanPage();
          sendResponse({ fields: this.detectedFields });
          break;
        case "HIGHLIGHT_FIELD":
          this.highlightField(request.fieldIndex);
          sendResponse({ success: true });
          break;
        case "APPLY_SUGGESTION":
          this.applySuggestion(request.fieldIndex, request.value);
          sendResponse({ success: true });
          break;
      }
      return true;
    });
  },

  scanPage() {
    const inputs = document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]), textarea, select');
    this.detectedFields = [];

    inputs.forEach((el, index) => {
      // Basic visibility check
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return;

      const category = FieldDetector.classify(el);
      const metadata = FieldDetector.extractMetadata(el);

      this.detectedFields.push({
        id: el.id || `field_${index}`,
        label: metadata.labelText || metadata.placeholder || metadata.name || `Field ${index + 1}`,
        category: category,
        type: el.tagName,
        index: index
      });

      // Tag the element with its index for easy reference
      el.dataset.assistantIndex = this.detectedFields.length - 1;
    });
  },

  highlightField(index) {
    const el = document.querySelector(`[data-assistant-index="${index}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      
      const originalOutline = el.style.outline;
      const originalTransition = el.style.transition;
      
      el.style.transition = 'outline 0.3s ease-in-out';
      el.style.outline = '4px solid #3b82f6'; // Bright blue
      el.style.outlineOffset = '2px';
      
      setTimeout(() => {
        el.style.outline = originalOutline;
        setTimeout(() => {
          el.style.transition = originalTransition;
        }, 300);
      }, 2000);
    }
  },

  applySuggestion(index, value) {
    try {
      const el = document.querySelector(`[data-assistant-index="${index}"]`);
      if (!el) return;

      if (el.tagName === 'SELECT') {
        this.fillSelect(el, value);
      } else {
        el.value = value;
      }
      
      // Trigger input and change events for framework compatibility (React, Vue, etc.)
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      
      // Visual feedback for applying
      const originalBg = el.style.backgroundColor;
      el.style.backgroundColor = '#ecfdf5'; // Light green
      setTimeout(() => {
        el.style.backgroundColor = originalBg;
      }, 1000);
    } catch (err) {
      console.error("FormAssistant: Error applying suggestion", err);
    }
  },

  fillSelect(el, value) {
    const options = Array.from(el.options);
    const lowerValue = value.toLowerCase().trim();
    
    // 1. Try exact value or text match
    let matchIndex = options.findIndex(opt => 
      opt.value.toLowerCase().trim() === lowerValue || 
      opt.text.toLowerCase().trim() === lowerValue
    );
    
    // 2. Try partial matching
    if (matchIndex === -1) {
      const valueNums = lowerValue.match(/\d+/g);
      
      matchIndex = options.findIndex(opt => {
        const optText = opt.text.toLowerCase();
        const optValue = opt.value.toLowerCase();
        
        // If we have numbers (like "1 year"), try matching numbers first
        if (valueNums) {
          const optNums = (optText + " " + optValue).match(/\d+/g);
          if (optNums && valueNums.some(n => optNums.includes(n))) return true;
        }

        // Fallback to basic containment
        return optText.includes(lowerValue) || lowerValue.includes(optText) ||
               optValue.includes(lowerValue) || lowerValue.includes(optValue);
      });
    }

    if (matchIndex !== -1) {
      el.selectedIndex = matchIndex;
      // Also set value directly as some selects rely on it
      el.value = options[matchIndex].value;
    }
  }
};

FormAssistant.init();
