# Smart Web Form Assistant (Chrome Extension)

A Chrome extension that intelligently analyzes, classifies, and assists users in filling web forms using heuristic-based detection.

## Setup Instructions

1.  **Clone/Download** this repository to your local machine.
2.  Open **Google Chrome**.
3.  Navigate to `chrome://extensions/`.
4.  Enable **Developer mode** (toggle in the top-right corner).
5.  Click **Load unpacked**.
6.  Select the project directory (`Flashfire Assignment`).
7.  The extension is now ready! Pin it to your toolbar for easy access.

## Architecture Overview

The extension follows a standard Chrome Extension (Manifest V3) architecture:

-   **Manifest V3**: Defines permissions, entry points, and scripts.
-   **Popup UI (`/popup`)**: A modern, responsive interface built with HTML/CSS/JS. It provides the "Scan Page" trigger and displays detected fields.
-   **Content Engine (`/scripts`)**:
    -   `detector.js`: Contains the core heuristic logic for field classification. It scans element attributes and surrounding text to determine category.
    -   `content.js`: Injects into active tabs, scans the DOM for form fields, and handles visual feedback (highlighting) and programmatic filling.
-   **Communication**: Uses asynchronous message passing between the Popup and Content Script.

## Approach to Technical Challenges

### Intelligent Field Detection
We scan the DOM for `input`, `textarea`, and `select` elements. Our logic automatically filters out non-interactive types (hidden, submit, button) to focus only on fillable data.

### Classification (Weighted Heuristics)
Instead of static mapping, we use a **weighted scoring system** to determine field categories:
-   **Primary (3 pts)**: Direct matches in `id`, `name`, or `autocomplete`.
-   **Secondary (1 pt)**: Matches in `placeholder` text or associated `<label>` text.
-   **Tertiary (Contextual)**: We scan preceding sibling labels, parent container text, and `aria-label` attributes.
-   **Validation**: Special logic for `type="email"` or `type="tel"` provides high-confidence boosts.

### Suggestion Engine
The extension uses a hardcoded sample profile. It maps detected categories into:
-   **Name**: "Test User"
-   **Email**: "test@example.com"
-   **Phone**: "9876543210"
-   **Skills**: "JavaScript, React"
-   **Experience**: "1 year in web development"
-   **Open-ended**: Generates a dynamic bio based on skills/experience.

## 🚀 Interview Demo Guide

To impress your interviewer, follow this 2-minute flow:

1.  **Preparation**: Load the extension in `chrome://extensions/` and open `test_form.html`.
2.  **Highlight Intelligence**: Explain that the extension doesn't just "autofill"—it **understands** the form. Click **Scan Page** and show the category chips.
3.  **Visual Assistance**: Click a field in the popup. Show how it **scrolls into view** and **highlights** the field on the page.
4.  **Selective Filling**: Click **Apply** on a few fields. Show how it handles both simple inputs and complex textareas.
5.  **Multi-Site Proof**: (The "Wow" factor) Open a real contact form (like Google Support) and show that the same logic works on a live website.

## Tradeoffs and Assumptions

-   **Heuristic vs. AI**: A heuristic approach is fast, zero-latency, and 100% privacy-friendly as no data leaves the browser. 
-   **Dropdown Handling**: The engine includes robust logic for matching profile data against dropdown (`select`) options using numeric and keyword analysis.
-   **Framework Compatibility**: We manually trigger `input` and `change` events to ensure the auto-filled data is correctly captured by modern frameworks like React, Vue, or Angular.
