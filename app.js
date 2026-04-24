let allJobs = [];
let filteredJobs = [];

const elements = {
    uploadInput: document.getElementById('json-upload'),
    fileInfo: document.getElementById('file-info'),
    filtersContainer: document.getElementById('filters-container'),
    
    // Filters
    searchCompany: document.getElementById('search-company'),
    searchJobTitle: document.getElementById('search-jobTitle'),
    dropdowns: {
        experienceLevel: document.getElementById('dropdown-experienceLevel'),
        yearsOfExperience: document.getElementById('dropdown-yearsOfExperience'),
        postedTime: document.getElementById('dropdown-postedTime'),
        applicationsCount: document.getElementById('dropdown-applicationsCount'),
        applyType: document.getElementById('dropdown-applyType')
    },
    blocklist: document.getElementById('blocklist'),
    
    // Stats & UI
    statTotal: document.getElementById('stat-total'),
    statFiltered: document.getElementById('stat-filtered'),
    jobsGrid: document.getElementById('jobs-grid'),
    emptyState: document.getElementById('empty-state'),
    exportBtn: document.getElementById('export-btn')
};

// Listeners
elements.uploadInput.addEventListener('change', handleFileUpload);
elements.searchCompany.addEventListener('input', applyFilters);
elements.searchJobTitle.addEventListener('input', applyFilters);
elements.blocklist.addEventListener('input', applyFilters);

Object.values(elements.dropdowns).forEach(select => {
    select.addEventListener('change', applyFilters);
});

elements.exportBtn.addEventListener('click', exportFilteredData);

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    elements.fileInfo.textContent = 'Loading...';
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            allJobs = JSON.parse(e.target.result);
            elements.fileInfo.textContent = `Loaded: ${file.name}`;
            
            // Activate filters
            elements.filtersContainer.style.opacity = '1';
            elements.filtersContainer.style.pointerEvents = 'auto';
            elements.exportBtn.disabled = false;
            
            elements.statTotal.textContent = allJobs.length;
            
            populateDropdowns();
            applyFilters();
            
        } catch (error) {
            elements.fileInfo.textContent = 'Error parsing JSON file.';
            console.error(error);
        }
    };
    reader.readAsText(file);
}

function populateDropdowns() {
    // Collect sets of unique values
    const uniqueValues = {
        experienceLevel: new Set(),
        yearsOfExperience: new Set(),
        postedTime: new Set(),
        applicationsCount: new Set(),
        applyType: new Set()
    };

    allJobs.forEach(job => {
        if (job.experienceLevel) uniqueValues.experienceLevel.add(job.experienceLevel);
        if (job.postedTime) uniqueValues.postedTime.add(job.postedTime);
        if (job.applicationsCount) uniqueValues.applicationsCount.add(job.applicationsCount);
        if (job.applyType) uniqueValues.applyType.add(job.applyType);
        
        if (Array.isArray(job.yearsOfExperience)) {
            if (job.yearsOfExperience.length === 0) {
                uniqueValues.yearsOfExperience.add("notspecified");
            } else {
                job.yearsOfExperience.forEach(exp => {
                    if (exp && exp.years) {
                        uniqueValues.yearsOfExperience.add(exp.years);
                    }
                });
            }
        }
    });

    // Populate each dropdown
    Object.keys(elements.dropdowns).forEach(key => {
        const select = elements.dropdowns[key];
        // Keep the "All" option, remove the rest
        select.innerHTML = '<option value="">All</option>';
        
        if (key === 'postedTime') {
            for (let i = 1; i <= 24; i++) {
                const option = document.createElement('option');
                option.value = i;
                option.textContent = `Within ${i} hour${i > 1 ? 's' : ''}`;
                select.appendChild(option);
            }
        } else {
            // Sort alphabetically and append
            const sortedArray = Array.from(uniqueValues[key]).sort();
            sortedArray.forEach(val => {
                const option = document.createElement('option');
                option.value = val;
                option.textContent = val;
                select.appendChild(option);
            });
        }
    });
}

function applyFilters() {
    if (allJobs.length === 0) return;

    const queryCompany = elements.searchCompany.value.toLowerCase().trim();
    const queryJobTitle = elements.searchJobTitle.value.toLowerCase().trim();
    
    // Parse blocked companies
    const blockText = elements.blocklist.value;
    const blockedCompanies = blockText.split(',')
        .map(c => c.trim().toLowerCase())
        .filter(c => c.length > 0);

    const valExpLevel = elements.dropdowns.experienceLevel.value;
    const valYearsExp = elements.dropdowns.yearsOfExperience.value;
    const valPostedTime = elements.dropdowns.postedTime.value;
    const valAppCount = elements.dropdowns.applicationsCount.value;
    const valApplyType = elements.dropdowns.applyType.value;

    filteredJobs = allJobs.filter(job => {
        // 1. Company Search Filter
        const companyName = (job.companyName || '').toLowerCase();
        if (queryCompany && !companyName.includes(queryCompany)) return false;

        // 2. Blocked Companies Filter
        if (blockedCompanies.some(bc => companyName.includes(bc))) return false;

        // 3. Job Title Search Filter
        const title = (job.jobTitle || '').toLowerCase();
        if (queryJobTitle && !title.includes(queryJobTitle)) return false;

        // 4. Exact Match Dropdowns
        if (valExpLevel && job.experienceLevel !== valExpLevel) return false;
        if (valAppCount && job.applicationsCount !== valAppCount) return false;
        if (valApplyType && job.applyType !== valApplyType) return false;

        // Posted Time logic
        if (valPostedTime) {
            const limitHours = parseInt(valPostedTime, 10);
            let jobHours = 0;
            if (job.postedTime) {
                const pt = job.postedTime.toLowerCase();
                if (pt.includes('minute')) {
                    jobHours = 0; // Less than 1 hour
                } else if (pt.includes('hour')) {
                    jobHours = parseInt(pt, 10) || 0;
                } else if (pt.includes('day')) {
                    jobHours = (parseInt(pt, 10) || 1) * 24;
                } else {
                    jobHours = 999;
                }
            } else {
                jobHours = 999;
            }
            if (jobHours > limitHours) return false;
        }

        // 4. Years of Experience (array check)
        if (valYearsExp) {
            if (!Array.isArray(job.yearsOfExperience)) return false;
            
            if (valYearsExp === "notspecified") {
                if (job.yearsOfExperience.length !== 0) return false;
            } else {
                const hasYears = job.yearsOfExperience.some(exp => exp && exp.years === valYearsExp);
                if (!hasYears) return false;
            }
        }

        return true;
    });

    elements.statFiltered.textContent = filteredJobs.length;
    renderJobs();
}

function renderJobs() {
    elements.jobsGrid.innerHTML = '';
    
    if (allJobs.length > 0) {
        elements.emptyState.style.display = 'none';
    }

    // To prevent freezing the browser on massive files, limit display to top 200 jobs
    // Note: The export will still export ALL filtered jobs.
    const displayLimit = Math.min(filteredJobs.length, 200);
    
    for (let i = 0; i < displayLimit; i++) {
        const job = filteredJobs[i];
        
        // Format years of experience array for display
        let yearsDisplay = 'None specified';
        if (Array.isArray(job.yearsOfExperience) && job.yearsOfExperience.length > 0) {
            yearsDisplay = job.yearsOfExperience.map(y => y.years).join(', ');
        }

        const card = document.createElement('div');
        card.className = 'job-card';
        card.innerHTML = `
            <div class="job-header">
                <div>
                    <div class="job-title">${escapeHTML(job.jobTitle || 'Unknown Title')}</div>
                    <div class="job-company">${escapeHTML(job.companyName || 'Unknown Company')}</div>
                </div>
            </div>
            <div style="font-size: 0.85rem; color: var(--text-2);">
                <div>${escapeHTML(job.location || '')}</div>
                <div style="margin-top: 4px;">Posted: ${escapeHTML(job.postedTime || '')}</div>
            </div>
            <div class="job-meta">
                ${job.experienceLevel ? `<span class="meta-tag highlight">${escapeHTML(job.experienceLevel)}</span>` : ''}
                <span class="meta-tag">Exp: ${escapeHTML(yearsDisplay)}</span>
                ${job.applyType ? `<span class="meta-tag">${escapeHTML(job.applyType)}</span>` : ''}
            </div>
        `;
        
        elements.jobsGrid.appendChild(card);
    }

    if (filteredJobs.length > displayLimit) {
        const moreMsg = document.createElement('div');
        moreMsg.style.gridColumn = '1 / -1';
        moreMsg.style.textAlign = 'center';
        moreMsg.style.color = 'var(--text-3)';
        moreMsg.style.padding = '20px';
        moreMsg.textContent = `Showing top 200 out of ${filteredJobs.length} results. Export JSON to see all.`;
        elements.jobsGrid.appendChild(moreMsg);
    }
}

function exportFilteredData() {
    if (filteredJobs.length === 0) {
        alert("No jobs to export!");
        return;
    }
    
    const dataStr = JSON.stringify(filteredJobs, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = 'linkedin-jobs-filtered.json';
    document.body.appendChild(a);
    a.click();
    
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Utility to prevent XSS in innerHTML
function escapeHTML(str) {
    if (!str) return '';
    return str.toString()
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
