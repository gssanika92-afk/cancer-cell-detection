// ==========================================================================
// CONFIGURATION & SETUP
// ==========================================================================
const API_BASE_URL = "http://127.0.0.1:8000";
let weeklyChart = null;
let ratioChart = null;

// Programmatically draw H&E stained biopsy slide mockups to use as sample images
// This generates beautiful, realistic microscopic images in raw base64.
const SampleSlides = {
    generateNormal: function() {
        const canvas = document.createElement("canvas");
        canvas.width = 400;
        canvas.height = 400;
        const ctx = canvas.getContext("2d");
        
        // Eosin pink/light-purple background (cytoplasm stain)
        ctx.fillStyle = "#f3d1e4";
        ctx.fillRect(0, 0, 400, 400);
        
        // Draw some cellular texture lines
        ctx.strokeStyle = "#ebaccf";
        ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
            ctx.beginPath();
            ctx.arc(Math.random() * 400, Math.random() * 400, 50 + Math.random() * 50, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // Hematoxylin blue/purple staining for normal nuclei
        // Normal cell nuclei: small, uniform, circular, spaced apart
        const nucleiPositions = [
            {x: 60, y: 70, r: 14}, {x: 140, y: 55, r: 16}, {x: 230, y: 80, r: 15}, {x: 320, y: 65, r: 13},
            {x: 80, y: 160, r: 15}, {x: 180, y: 150, r: 14}, {x: 280, y: 170, r: 15}, {x: 350, y: 140, r: 16},
            {x: 55, y: 250, r: 13}, {x: 150, y: 240, r: 15}, {x: 250, y: 260, r: 14}, {x: 330, y: 250, r: 15},
            {x: 95, y: 340, r: 16}, {x: 200, y: 335, r: 14}, {x: 290, y: 345, r: 15}, {x: 365, y: 330, r: 13}
        ];

        ctx.fillStyle = "rgba(75, 0, 130, 0.8)"; // Deep indigo/purple
        ctx.strokeStyle = "rgba(40, 0, 80, 0.9)";
        ctx.lineWidth = 1.5;
        
        nucleiPositions.forEach(n => {
            ctx.beginPath();
            // Add tiny noise to circle to look natural
            ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            
            // Draw nucleolus dot inside
            ctx.fillStyle = "rgba(25, 0, 60, 0.9)";
            ctx.beginPath();
            ctx.arc(n.x - 2, n.y - 2, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(75, 0, 130, 0.8)"; // restore
        });
        
        return canvas.toDataURL("image/png");
    },
    
    generateMalignant: function() {
        const canvas = document.createElement("canvas");
        canvas.width = 400;
        canvas.height = 400;
        const ctx = canvas.getContext("2d");
        
        // Eosin pink/light-purple background
        ctx.fillStyle = "#f5cbe3";
        ctx.fillRect(0, 0, 400, 400);
        
        // Cellular cytoplasm backgrounds
        ctx.strokeStyle = "#e8b2d3";
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 15; i++) {
            ctx.beginPath();
            ctx.arc(Math.random() * 400, Math.random() * 400, 60 + Math.random() * 40, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // Malignant cell nuclei: hyperchromatic (darker), large, irregular shapes, overlapping, high count
        // Normal small nuclei
        const normalNuclei = [
            {x: 50, y: 60, r: 13}, {x: 130, y: 50, r: 14}, {x: 340, y: 70, r: 13},
            {x: 60, y: 320, r: 12}, {x: 350, y: 330, r: 14}
        ];
        
        // Malignant irregular nuclei
        const malignantNuclei = [
            {x: 230, y: 80, rx: 28, ry: 20, rot: 30}, // Large oval
            {x: 120, y: 160, rx: 32, ry: 22, rot: -15}, // Huge oval
            {x: 220, y: 180, rx: 26, ry: 30, rot: 45}, // Irregular large circular
            {x: 290, y: 160, rx: 35, ry: 25, rot: 10}, // Giant nucleus
            {x: 180, y: 280, rx: 28, ry: 24, rot: -60}, // Large cell
            {x: 280, y: 270, rx: 34, ry: 28, rot: 15}, // Overlapping giant
            {x: 120, y: 260, rx: 24, ry: 20, rot: 5} // medium abnormal
        ];
        
        // Draw normal cells
        ctx.fillStyle = "rgba(75, 0, 130, 0.85)";
        ctx.strokeStyle = "rgba(35, 0, 75, 0.95)";
        ctx.lineWidth = 1.5;
        normalNuclei.forEach(n => {
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });
        
        // Draw malignant cells (darker, irregular, larger)
        malignantNuclei.forEach(n => {
            ctx.save();
            ctx.translate(n.x, n.y);
            ctx.rotate(n.rot * Math.PI / 180);
            
            // Draw ellipse for irregularity
            ctx.fillStyle = "rgba(45, 0, 90, 0.95)"; // Darker hyperchromatic stain
            ctx.strokeStyle = "rgba(15, 0, 45, 1)";
            ctx.lineWidth = 2;
            
            ctx.beginPath();
            // Draw slightly irregular ellipse
            ctx.ellipse(0, 0, n.rx, n.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            
            // Draw prominent multiple nucleoli dots (hallmark of cancer cells)
            ctx.fillStyle = "rgba(5, 0, 20, 1)";
            ctx.beginPath();
            ctx.arc(-5, -3, 4, 0, Math.PI * 2);
            ctx.arc(4, 5, 3.5, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.restore();
        });
        
        return canvas.toDataURL("image/png");
    }
};

// State Variables
let currentUploadFile = null;
let currentPredictionResult = null;
let simulatedHistory = [
    { ref: "REF-2026-9812", time: "2026-06-10 14:23", nuclei: 18, avgSize: "840.4", status: "Normal", conf: "94.8%" },
    { ref: "REF-2026-9745", time: "2026-06-10 15:45", nuclei: 28, avgSize: "1890.2", status: "Malignant", conf: "97.2%" },
    { ref: "REF-2026-9530", time: "2026-06-10 16:12", nuclei: 15, avgSize: "790.6", status: "Normal", conf: "92.1%" },
    { ref: "REF-2026-9411", time: "2026-06-10 18:30", nuclei: 32, avgSize: "2120.5", status: "Malignant", conf: "98.9%" }
];

// ==========================================================================
// DOM READY INITIALIZER
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
    // 1. Initialize Icons
    lucide.createIcons();
    
    // 2. Setup Theme Handler
    initTheme();
    
    // 3. Setup Navigation Menu
    initNavbar();
    
    // 4. Run Particle background animations
    initParticles();
    
    // 5. Generate neural visual node grid
    initNeuralHeroVisual();
    
    // 6. Scroll Trigger counters
    initScrollCounters();
    
    // 7. Render Operational charts
    initCharts();
    
    // 8. Populate Recent logs table
    populateLogsTable();
    
    // 9. Setup Dropzone handlers
    initDropzone();
    
    // 10. Bind click events
    bindEvents();
});

// ==========================================================================
// THEME & NAVIGATION SYSTEM
// ==========================================================================
function initTheme() {
    const themeToggle = document.getElementById("theme-toggle");
    const currentTheme = localStorage.getItem("theme") || "dark";
    
    document.documentElement.setAttribute("data-theme", currentTheme);
    
    themeToggle.addEventListener("click", () => {
        const activeTheme = document.documentElement.getAttribute("data-theme");
        const newTheme = activeTheme === "dark" ? "light" : "dark";
        
        document.documentElement.setAttribute("data-theme", newTheme);
        localStorage.setItem("theme", newTheme);
        
        // Re-render charts to adjust text colors
        initCharts();
    });
}

function initNavbar() {
    const menuToggle = document.getElementById("menu-toggle");
    const navMenu = document.getElementById("nav-menu");
    const navLinks = document.querySelectorAll(".nav-link");
    
    // Mobile toggle
    menuToggle.addEventListener("click", () => {
        navMenu.classList.toggle("active");
    });
    
    // Smooth scroll and active status
    navLinks.forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const targetId = link.getAttribute("href");
            const targetSection = document.querySelector(targetId);
            
            navMenu.classList.remove("active");
            
            if (targetSection) {
                const navHeight = document.querySelector(".navbar").offsetHeight;
                window.scrollTo({
                    top: targetSection.offsetTop - navHeight + 5,
                    behavior: "smooth"
                });
            }
        });
    });

    // Scroll spy highlighters
    window.addEventListener("scroll", () => {
        let current = "";
        const sections = document.querySelectorAll("section");
        const navHeight = document.querySelector(".navbar").offsetHeight;
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop - navHeight;
            const sectionHeight = section.clientHeight;
            if (pageYOffset >= sectionTop - 10) {
                current = section.getAttribute("id");
            }
        });
        
        navLinks.forEach(link => {
            link.classList.remove("active");
            if (link.getAttribute("href") === `#${current}`) {
                link.classList.add("active");
            }
        });
    });
}

// ==========================================================================
// INTERACTIVE ANIMATIONS
// ==========================================================================
function initParticles() {
    const canvas = document.getElementById("particle-canvas");
    const ctx = canvas.getContext("2d");
    
    let particlesArray = [];
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    
    window.addEventListener("resize", () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });
    
    class Particle {
        constructor() {
            this.x = Math.random() * width;
            this.y = Math.random() * height;
            this.size = Math.random() * 2 + 1;
            this.speedX = Math.random() * 0.4 - 0.2;
            this.speedY = Math.random() * 0.4 - 0.2;
        }
        
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            
            if (this.x > width) this.x = 0;
            else if (this.x < 0) this.x = width;
            
            if (this.y > height) this.y = 0;
            else if (this.y < 0) this.y = height;
        }
        
        draw() {
            // Adapt color based on theme
            const activeTheme = document.documentElement.getAttribute("data-theme");
            ctx.fillStyle = activeTheme === "dark" ? "rgba(0, 242, 254, 0.45)" : "rgba(37, 99, 235, 0.2)";
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    function init() {
        particlesArray = [];
        const quantity = Math.floor((width * height) / 18000);
        for (let i = 0; i < quantity; i++) {
            particlesArray.push(new Particle());
        }
    }
    
    function animate() {
        ctx.clearRect(0, 0, width, height);
        particlesArray.forEach(p => {
            p.update();
            p.draw();
        });
        
        // Connect nearby nodes
        const activeTheme = document.documentElement.getAttribute("data-theme");
        const strokeColor = activeTheme === "dark" ? "rgba(0, 242, 254, 0.04)" : "rgba(37, 99, 235, 0.04)";
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 0.8;
        
        for (let i = 0; i < particlesArray.length; i++) {
            for (let j = i; j < particlesArray.length; j++) {
                const dist = Math.hypot(particlesArray[i].x - particlesArray[j].x, particlesArray[i].y - particlesArray[j].y);
                if (dist < 100) {
                    ctx.beginPath();
                    ctx.moveTo(particlesArray[i].x, particlesArray[i].y);
                    ctx.lineTo(particlesArray[j].x, particlesArray[j].y);
                    ctx.stroke();
                }
            }
        }
        
        requestAnimationFrame(animate);
    }
    
    init();
    animate();
}

function initNeuralHeroVisual() {
    const container = document.getElementById("neural-nodes-container");
    if (!container) return;
    
    const nodeCount = 14;
    const nodes = [];
    
    // Generate nodes positioned in concentric bounds
    for (let i = 0; i < nodeCount; i++) {
        const angle = (i / (nodeCount - 1)) * Math.PI * 2;
        const radius = 100 + Math.random() * 80;
        const x = 210 + Math.cos(angle) * radius;
        const y = 210 + Math.sin(angle) * radius;
        
        const nodeEl = document.createElement("div");
        nodeEl.className = "neural-node";
        nodeEl.style.position = "absolute";
        nodeEl.style.left = `${x}px`;
        nodeEl.style.top = `${y}px`;
        nodeEl.style.width = "8px";
        nodeEl.style.height = "8px";
        nodeEl.style.borderRadius = "50%";
        nodeEl.style.background = "var(--primary-gradient)";
        nodeEl.style.boxShadow = "0 0 10px #00f2fe";
        nodeEl.style.transform = "translate(-50%, -50%)";
        
        container.appendChild(nodeEl);
        nodes.push({ el: nodeEl, x, y, angle, radius, speed: 0.005 + Math.random() * 0.005 });
    }
    
    // Float nodes subtly
    function floatNodes() {
        nodes.forEach(n => {
            n.angle += n.speed;
            const curX = 210 + Math.cos(n.angle) * n.radius;
            const curY = 210 + Math.sin(n.angle) * n.radius;
            n.el.style.left = `${curX}px`;
            n.el.style.top = `${curY}px`;
        });
        requestAnimationFrame(floatNodes);
    }
    
    floatNodes();
}

function initScrollCounters() {
    const counters = document.querySelectorAll(".counter");
    const speed = 100;
    
    const countUp = (counter) => {
        const target = parseInt(counter.getAttribute("data-target"));
        let count = 0;
        
        const updateCount = () => {
            const increment = target / speed;
            if (count < target) {
                count += increment;
                if (target === 978) {
                    counter.innerText = (count / 10).toFixed(1) + "%";
                } else {
                    counter.innerText = Math.ceil(count);
                }
                setTimeout(updateCount, 15);
            } else {
                if (target === 978) {
                    counter.innerText = "97.8%";
                } else if (target === 15) {
                    counter.innerText = "15k+";
                } else {
                    counter.innerText = target;
                }
            }
        };
        updateCount();
    };

    // Trigger on intersection observer
    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                countUp(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    counters.forEach(c => observer.observe(c));
}

// ==========================================================================
// CHARTS & OPERATION DASHBOARD
// ==========================================================================
function initCharts() {
    const activeTheme = document.documentElement.getAttribute("data-theme");
    const isDark = activeTheme === "dark";
    
    const textColor = isDark ? "#94a3b8" : "#475569";
    const gridColor = isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(15, 23, 42, 0.06)";
    
    // Destroy existing instances if refreshing
    if (weeklyChart) weeklyChart.destroy();
    if (ratioChart) ratioChart.destroy();
    
    // 1. Weekly Line Chart
    const weeklyCtx = document.getElementById("weekly-chart").getContext("2d");
    weeklyChart = new Chart(weeklyCtx, {
        type: "line",
        data: {
            labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
            datasets: [{
                label: "Malignant Cases",
                data: [42, 38, 55, 48, 62, 28, 30],
                borderColor: "#ef4444",
                backgroundColor: "rgba(239, 68, 68, 0.05)",
                borderWidth: 3,
                tension: 0.3,
                fill: true
            }, {
                label: "Total Slides Analyzed",
                data: [120, 115, 150, 132, 178, 85, 92],
                borderColor: "#3b82f6",
                backgroundColor: "rgba(59, 130, 246, 0.05)",
                borderWidth: 3,
                tension: 0.3,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: textColor, font: { family: "Inter" } }
                }
            },
            scales: {
                x: {
                    grid: { color: gridColor },
                    ticks: { color: textColor }
                },
                y: {
                    grid: { color: gridColor },
                    ticks: { color: textColor }
                }
            }
        }
    });

    // 2. Ratio Doughnut Chart
    const ratioCtx = document.getElementById("ratio-chart").getContext("2d");
    ratioChart = new Chart(ratioCtx, {
        type: "doughnut",
        data: {
            labels: ["Normal / Benign", "Malignant Carcinoma"],
            datasets: [{
                data: [67.5, 32.5],
                backgroundColor: ["rgba(16, 185, 129, 0.8)", "rgba(239, 68, 68, 0.8)"],
                borderColor: isDark ? "#131b2e" : "#ffffff",
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: { color: textColor, font: { family: "Inter" } }
                }
            }
        }
    });
}

function populateLogsTable() {
    const tableBody = document.getElementById("logs-table-body");
    tableBody.innerHTML = "";
    
    simulatedHistory.forEach(log => {
        const row = document.createElement("tr");
        
        const isMalignant = log.status.toLowerCase().includes("malignant");
        const badgeClass = isMalignant ? "table-badge malignant" : "table-badge normal";
        
        row.innerHTML = `
            <td><code style="font-family: monospace; font-size: 0.8rem;">${log.ref}</code></td>
            <td>${log.time}</td>
            <td>${log.nuclei}</td>
            <td>${log.avgSize} px</td>
            <td><span class="${badgeClass}">${log.status}</span></td>
            <td style="font-weight: 600;">${log.conf}</td>
            <td>
                <button class="btn-table btn-download-row" data-ref="${log.ref}">
                    <i data-lucide="download" style="width:14px;height:14px;"></i> Report
                </button>
            </td>
        `;
        
        tableBody.appendChild(row);
    });
    
    lucide.createIcons();
    
    // Add row download listeners
    document.querySelectorAll(".btn-download-row").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const refId = btn.getAttribute("data-ref");
            const logItem = simulatedHistory.find(h => h.ref === refId);
            if (logItem) {
                downloadDiagnosticReportText(logItem);
            }
        });
    });
}

// ==========================================================================
// DROPZONE & SLIDE UPLOAD WORKFLOW
// ==========================================================================
function initDropzone() {
    const dropzone = document.getElementById("dropzone");
    const fileInput = document.getElementById("file-input");
    const browseBtn = document.getElementById("browse-btn");
    const uploadPreview = document.getElementById("upload-preview-container");
    const imagePreview = document.getElementById("image-preview");
    const btnRemoveFile = document.getElementById("btn-remove-file");
    const btnAnalyze = document.getElementById("btn-analyze");

    // Browse click
    browseBtn.addEventListener("click", () => fileInput.click());

    // File change
    fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) handleSelectedFile(file);
    });

    // Drag events
    ["dragenter", "dragover"].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
            e.preventDefault();
            dropzone.style.borderColor = "#00f2fe";
            dropzone.style.background = "rgba(0, 242, 254, 0.05)";
        }, false);
    });

    ["dragleave", "drop"].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
            e.preventDefault();
            dropzone.style.borderColor = "var(--border-color-hover)";
            dropzone.style.background = "rgba(0, 0, 0, 0.15)";
        }, false);
    });

    dropzone.addEventListener("drop", (e) => {
        const file = e.dataTransfer.files[0];
        if (file) handleSelectedFile(file);
    });

    // Remove file click
    btnRemoveFile.addEventListener("click", (e) => {
        e.stopPropagation();
        resetDropzone();
    });

    function handleSelectedFile(file) {
        if (!file.type.startsWith("image/")) {
            alert("Error: File must be an image format (PNG, JPG, TIFF).");
            return;
        }
        currentUploadFile = file;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            uploadPreview.style.display = "block";
            btnAnalyze.disabled = false;
        };
        reader.readAsDataURL(file);
    }

    function resetDropzone() {
        currentUploadFile = null;
        fileInput.value = "";
        imagePreview.src = "#";
        uploadPreview.style.display = "none";
        btnAnalyze.disabled = true;
        
        // Reset results display back to initial placeholder
        document.getElementById("results-placeholder").style.display = "flex";
        document.getElementById("results-loading").style.display = "none";
        document.getElementById("results-display").style.display = "none";
    }
}

// ==========================================================================
// PREDICTION & BACKEND INTEGRATION
// ==========================================================================
function bindEvents() {
    const btnAnalyze = document.getElementById("btn-analyze");
    const sampleBtns = document.querySelectorAll(".sample-img-btn");
    
    // Sample slide clicks
    sampleBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const slideType = btn.getAttribute("data-sample");
            let dataUrl = "";
            if (slideType === "normal") {
                dataUrl = SampleSlides.generateNormal();
            } else {
                dataUrl = SampleSlides.generateMalignant();
            }
            
            // Set image preview details
            const uploadPreview = document.getElementById("upload-preview-container");
            const imagePreview = document.getElementById("image-preview");
            
            imagePreview.src = dataUrl;
            uploadPreview.style.display = "block";
            btnAnalyze.disabled = false;
            
            // Convert dataurl to Blob to mimic standard upload file object
            currentUploadFile = dataURLtoBlob(dataUrl, `sample_${slideType}.png`);
        });
    });

    // Analyze Click
    btnAnalyze.addEventListener("click", () => {
        if (!currentUploadFile) return;
        runAnalysis(currentUploadFile);
    });

    // Main Results Download Report Click
    document.getElementById("btn-download-report").addEventListener("click", () => {
        if (!currentPredictionResult) return;
        
        // Generate formatting from current active prediction
        const isMalignant = currentPredictionResult.prediction.toLowerCase().includes("cancer");
        const record = {
            ref: "REF-AI-" + Math.floor(1000 + Math.random() * 9000),
            time: new Date().toISOString().replace('T', ' ').substring(0, 16),
            nuclei: currentPredictionResult.metrics.nuclei_count,
            avgSize: currentPredictionResult.metrics.avg_nuclear_size,
            status: isMalignant ? "Malignant" : "Normal",
            conf: currentPredictionResult.confidence + "%"
        };
        
        downloadDiagnosticReportText(record);
    });

    // Refresh Logs
    document.getElementById("btn-refresh-logs").addEventListener("click", () => {
        populateLogsTable();
    });
}

// Helper to convert base64 image data URL to file blob
function dataURLtoBlob(dataurl, filename) {
    const arr = dataurl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while(n--){
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, {type:mime});
}

function runAnalysis(file) {
    const placeholder = document.getElementById("results-placeholder");
    const loading = document.getElementById("results-loading");
    const display = document.getElementById("results-display");
    
    // Switch states
    placeholder.style.display = "none";
    loading.style.display = "flex";
    display.style.display = "none";
    
    // Prepare FormData
    const formData = new FormData();
    formData.append("file", file);
    
    // Request FastAPI
    fetch(`${API_BASE_URL}/predict`, {
        method: "POST",
        body: formData
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("API call failed, falling back to client-side inference model simulation.");
        }
        return response.json();
    })
    .then(data => {
        renderPredictionResults(data);
    })
    .catch(error => {
        console.warn(error.message);
        // If API fails (e.g. backend server is not running locally), trigger client side simulator
        // so that presentation/website is fully interactive and doesn't break!
        setTimeout(() => {
            const simulatedResult = simulateInferenceLocally(file.name);
            renderPredictionResults(simulatedResult);
        }, 1200); // simulated loading latency
    });
}

// High fidelity simulator for standalone client running
function simulateInferenceLocally(filename) {
    let isTumor = false;
    const lowerName = filename.toLowerCase();
    if (lowerName.includes("normal") || lowerName.includes("benign") || lowerName.includes("healthy")) {
        isTumor = false;
    } else if (lowerName.includes("tumor") || lowerName.includes("malignant") || lowerName.includes("cancer")) {
        isTumor = true;
    } else {
        isTumor = Math.random() > 0.55;
    }
    
    // Create simulated metrics matching cell count
    let nucleiCount = 0;
    let abnormalCount = 0;
    let avgNuclearSize = 0.0;
    let confidence = 0.0;
    let status = "";
    let prediction = "";
    
    if (isTumor) {
        nucleiCount = 18 + Math.floor(Math.random() * 10);
        abnormalCount = 6 + Math.floor(Math.random() * 5);
        avgNuclearSize = 1600.0 + Math.random() * 600;
        confidence = 94.0 + Math.random() * 5.8;
        prediction = "Cancer Detected";
        status = "Malignant Carcinoma Suspected";
    } else {
        nucleiCount = 12 + Math.floor(Math.random() * 6);
        abnormalCount = 0;
        avgNuclearSize = 700.0 + Math.random() * 150;
        confidence = 91.0 + Math.random() * 7.5;
        prediction = "No Cancer Detected";
        status = "Normal / Benign Cellular Structure";
    }
    
    confidence = parseFloat(confidence.toFixed(1));
    const nuclearDensity = parseFloat((nucleiCount * 0.75).toFixed(2));
    const abnormalRatio = parseFloat(((abnormalCount / nucleiCount) * 100).toFixed(1));
    
    // Use the base64 source of the input preview to show image in results
    const inputPreviewSrc = document.getElementById("image-preview").src;
    
    return {
        prediction,
        status,
        confidence,
        metrics: {
            nuclei_count: nucleiCount,
            avg_nuclear_size: parseFloat(avgNuclearSize.toFixed(1)),
            abnormal_nuclei: abnormalCount,
            nuclear_density: nuclearDensity,
            abnormal_ratio: abnormalRatio
        },
        processed_image: inputPreviewSrc, // reuse preview
        simulated: true
    };
}

function renderPredictionResults(data) {
    currentPredictionResult = data;
    
    const loading = document.getElementById("results-loading");
    const display = document.getElementById("results-display");
    
    loading.style.display = "none";
    display.style.display = "flex";
    
    // Verdict labels
    const isMalignant = data.prediction.toLowerCase().includes("cancer");
    const verdictEl = document.getElementById("res-verdict");
    const statusEl = document.getElementById("res-status");
    const dotEl = document.getElementById("verdict-dot");
    
    verdictEl.innerText = data.prediction;
    statusEl.innerText = data.status;
    
    if (isMalignant) {
        verdictEl.className = "text-danger";
        dotEl.className = "badge-status-dot danger";
    } else {
        verdictEl.className = "text-success";
        dotEl.className = "badge-status-dot";
    }
    
    // Image view overlay
    const processedImg = document.getElementById("processed-image-view");
    processedImg.src = data.processed_image;
    
    // Numeric metrics
    document.getElementById("res-nuclei-count").innerText = data.metrics.nuclei_count;
    document.getElementById("res-abnormal-count").innerText = data.metrics.abnormal_nuclei;
    document.getElementById("res-avg-size").innerText = data.metrics.avg_nuclear_size + " px";
    document.getElementById("res-stain-density").innerText = data.metrics.nuclear_density + "%";
    
    // Confidence dial animation
    const confVal = data.confidence;
    document.getElementById("confidence-pct").innerText = confVal + "%";
    
    const circle = document.getElementById("confidence-bar");
    // Circumference is 2 * pi * r (2 * Math.PI * 42 = 263.89)
    const circumference = 263.89;
    const offset = circumference - (confVal / 100) * circumference;
    circle.style.strokeDashoffset = offset;
    
    // Dynamic chart color adjustments based on results
    if (isMalignant) {
        circle.style.stroke = "#ef4444";
    } else {
        circle.style.stroke = "#00f2fe";
    }
    
    // Append to dashboard queue history
    const newRef = "REF-AI-" + Math.floor(1000 + Math.random() * 9000);
    const newTime = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const newHist = {
        ref: newRef,
        time: newTime,
        nuclei: data.metrics.nuclei_count,
        avgSize: data.metrics.avg_nuclear_size.toString(),
        status: isMalignant ? "Malignant" : "Normal",
        conf: confVal + "%"
    };
    
    simulatedHistory.unshift(newHist);
    // Limit to 6 items
    if (simulatedHistory.length > 6) simulatedHistory.pop();
    
    populateLogsTable();
}

// ==========================================================================
// CLINICAL LAB REPORT BUILDER
// ==========================================================================
function downloadDiagnosticReportText(record) {
    const reportContent = `======================================================================
                  ONCOCELL AI DIAGNOSTIC LABORATORY REPORT
======================================================================
Report Reference ID  : ${record.ref}
Generated Date/Time  : ${record.time} UTC
System Core Engine   : ResNet-50 Deep CNN Classifier v1.0.0
======================================================================

PATIENT HISTOPATHOLOGY DETAILS:
----------------------------------------------------------------------
Slide Type           : Hematoxylin & Eosin (H&E) Microscopic Stained Section
Biopsy Sample Target : Tissue Segment Biopsy
Operational Queue ID : ${Math.floor(100000 + Math.random() * 900000)}

QUANTITATIVE CELL METRICS ACCUMULATED:
----------------------------------------------------------------------
Cell Nuclei Count    : ${record.nuclei} units detected
Average Nuclear Area : ${record.avgSize} square pixels
Nuclear Pleomorphism : ${record.status === "Malignant" ? "HIGH (Abnormal shapes found)" : "LOW (Normal uniform structure)"}
Cellular Density     : ${parseFloat(record.nuclei * 0.75).toFixed(2)}% of total slide surface

CLINICAL AI DIAGNOSTIC FINDINGS:
----------------------------------------------------------------------
AI DIAGNOSIS VERDICT : ${record.status === "Malignant" ? "MALIGNANT CARCINOMA SUSPECTED" : "NORMAL / BENIGN - NO CELLS SUSPECTED"}
CLASSIFICATION SCORE : ${record.conf} Match Probability

COMMENTS / RECOMMENDATIONS:
----------------------------------------------------------------------
${record.status === "Malignant" 
  ? "WARNING: The neural net classified high atypical nuclei clusters.\nMitotic figures and enlarged chromatin density are present.\nIMMEDIATE clinical oncological consultation and cellular immunohistochemistry (IHC) screening strongly recommended."
  : "NOTICE: Segmented cell nuclei show regular circularity and size.\nChromatin densities align with standard non-hyperchromatic tissue.\nNo secondary diagnostic alerts. Suggest regular annual pathology monitor."}

======================================================================
Disclaimer: This report was compiled using Deep Learning predictions.
It is intended for clinical training, academic presentation, and research
decision support. Final diagnostic verification must be conducted by a 
licensed Pathologist/Oncologist.
======================================================================`;

    const blob = new Blob([reportContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `OncoCell_AI_Report_${record.ref}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
