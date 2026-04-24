# Dynamic LinkedIn Job Filter

This is a modern, web-based tool designed to dynamically parse and filter large JSON datasets of LinkedIn Jobs. 

## Origin and Goal
The initial request for this application was to build a tool to ingest a linkedin-jobs.json file and dynamically generate UI filters based on the unique fields found within the dataset.

Specifically, the user requested the ability to filter by:
* jobTitle (as a text search box)
* companyName (as a text search box)
* experienceLevel (dropdown automatically populated with values like "Entry level", "Associate", etc.)
* yearsOfExperience (dropdown extracting the exact years string, and mapping empty arrays [] to "notspecified")
* postedTime (custom dropdown to filter "within X hours" from 1 to 24 hours)
* pplicationsCount
* pplyType

Additionally, the application required:
1. A text area to input "Blocked Companies" (comma separated) that instantly hides those companies from the results.
2. An "Export JSON" feature to allow the user to download the filtered subset of jobs as a new JSON file.

## What Was Done

To fulfill these requirements, a standalone, static web application was built without the need for a backend server or complex build tools.

### 1. UI & Design
* Built a premium, dark-mode user interface using plain HTML (index.html) and CSS (styles.css).
* Included dynamic stat counters (Total Jobs vs. Filtered Jobs) that update in real time.
* Used CSS Grid for the job cards layout to ensure a responsive, clean display.

### 2. Application Logic (pp.js)
* **File Upload & Parsing**: Handled via the browser's FileReader API to keep data processing local, fast, and secure.
* **Dynamic Value Extraction**: Wrote logic to iterate over the entire uploaded JSON file on load. It builds a mathematical Set for each relevant field to discover every possible unique value present in the dataset.
* **Dropdown Population**: Automatically generates <option> elements for the dropdowns based on the extracted unique values.
* **Complex Data Handling**: 
    * Specifically handled the yearsOfExperience field (which was an array of objects) to extract just the years property, and assigned "notspecified" to jobs where the array was empty.
    * Converted the postedTime text strings (like "5 hours ago", "21 minutes ago") into an integer logic system, allowing the "Within X Hours" dropdown to accurately filter the list.
* **Real-time Filtering**: Attached event listeners to all inputs to re-filter the displayed list instantaneously as the user types or selects options.
* **JSON Export**: Leveraged the Blob API to serialize the currently filtered Javascript object array back into a .json file and trigger a browser download.
