/**
 * popup.js - Controller for the extension popup UI.
 */

// Sample Profile as requested
const USER_PROFILE = {
  name: "Test User",
  email: "test@example.com",
  phone: "9876543210",
  skills: "JavaScript, React",
  experience: "1 year in web development"
};

const CATEGORY_MAP = {
  "Name": "name",
  "Email": "email",
  "Phone": "phone",
  "Skills": "skills",
  "Experience": "experience"
};

document.addEventListener('DOMContentLoaded', () => {
  const scanBtn = document.getElementById('scan-btn');
  const welcomeView = document.getElementById('welcome-view');
  const resultsView = document.getElementById('results-view');
  const fieldList = document.getElementById('field-list');
  const totalCountEl = document.getElementById('total-count');
  const categoryChips = document.getElementById('category-chips');
  const template = document.getElementById('field-item-template');

  scanBtn.addEventListener('click', async () => {
    scanBtn.disabled = true;
    scanBtn.innerText = "Scanning...";

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Send message to content script
      chrome.tabs.sendMessage(tab.id, { action: "SCAN_PAGE" }, (response) => {
        if (chrome.runtime.lastError) {
          console.error(chrome.runtime.lastError);
          alert("Could not scan page. Try refreshing the tab.");
          scanBtn.disabled = false;
          scanBtn.innerText = "Scan Page";
          return;
        }

        if (response && response.fields) {
          renderResults(response.fields);
        }
        
        scanBtn.disabled = false;
        scanBtn.innerText = "Scan Page";
      });
    } catch (err) {
      console.error(err);
      scanBtn.disabled = false;
      scanBtn.innerText = "Scan Page";
    }
  });

  function renderResults(fields) {
    welcomeView.classList.add('hidden');
    resultsView.classList.remove('hidden');
    
    fieldList.innerHTML = '';
    categoryChips.innerHTML = '';
    totalCountEl.innerText = fields.length;

    const categories = {};

    fields.forEach((field) => {
      // Track categories for chips
      categories[field.category] = (categories[field.category] || 0) + 1;

      // Create list item
      const clone = template.content.cloneNode(true);
      const item = clone.querySelector('.field-item');
      const label = clone.querySelector('.field-label');
      const category = clone.querySelector('.field-category');
      const suggestion = clone.querySelector('.suggestion-text span');
      const applyBtn = clone.querySelector('.apply-btn');

      label.innerText = field.label;
      category.innerText = field.category;

      const profileKey = CATEGORY_MAP[field.category];
      let suggestionValue = "N/A";
      
      if (profileKey && USER_PROFILE[profileKey]) {
        suggestionValue = USER_PROFILE[profileKey];
      } else if (field.category === "Open-ended") {
        suggestionValue = `I am highly skilled in ${USER_PROFILE.skills} and have ${USER_PROFILE.experience}.`;
      }

      suggestion.innerText = suggestionValue;

      // Event: Highlight on click
      item.addEventListener('click', () => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          chrome.tabs.sendMessage(tabs[0].id, { 
            action: "HIGHLIGHT_FIELD", 
            fieldIndex: field.index 
          });
        });
      });

      // Event: Apply suggestion
      applyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (suggestionValue !== "N/A") {
          chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            chrome.tabs.sendMessage(tabs[0].id, { 
              action: "APPLY_SUGGESTION", 
              fieldIndex: field.index,
              value: suggestionValue
            });
          });
        }
      });

      fieldList.appendChild(clone);
    });

    // Render category chips
    Object.entries(categories).forEach(([name, count]) => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.innerText = `${name}: ${count}`;
      categoryChips.appendChild(chip);
    });
  }
});
