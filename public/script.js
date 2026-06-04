document.getElementById("predictBtn").addEventListener("click", async () => {
  const rank = document.getElementById("rank").value;
  const category = document.getElementById("category").value;
  const year = document.getElementById("year").value;
  const resultsContainer = document.getElementById("resultsContainer");

  if (!rank) {
    alert("Please enter your rank");
    return;
  }

  resultsContainer.innerHTML = "Searching databases...";

  try {
    const response = await fetch("/api/predict", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ rank, category, year }),
    });

    const data = await response.json();

    if (data.totalCollegesFound === 0) {
      resultsContainer.innerHTML =
        "No standard matches found for this in Round 3 data";
      return;
    }

    // Render out the flat, sorted results cleanly
    resultsContainer.innerHTML = "";

    data.results.forEach((item) => {
      const rowDiv = document.createElement("div");
      rowDiv.className = "choice-item";
      rowDiv.style.marginBottom = "0.5rem";
      rowDiv.style.padding = "0.75rem";
      rowDiv.style.border = "1px solid #eee";
      rowDiv.style.borderRadius = "4px";

      let badgeClass = "medium";
      if (item.admissionChance.includes("High")) badgeClass = "high";
      if (item.admissionChance.includes("Low")) badgeClass = "low";

      const infoContainer = document.createElement("div");
      infoContainer.innerHTML = `
      <strong> 🏢 ${item.collegeName}</strong><br>
      <span style="font-size: 0.9rem; color: #444;">${item.branch}</span>
      <span class="badge ${badgeClass}">${item.admissionChance}</span>
      <small style="color: #666;">(Cutoff: ${item.closingRank})</small>
      `;

      const addBtn = document.createElement("button");
      addBtn.innerText = "Add to List";
      addBtn.style.width = "auto";
      addBtn.style.margin = "0";

      addBtn.addEventListener("click", () => {
        addToChoiceList(item.collegeName, item.branch);
      });

      rowDiv.appendChild(infoContainer);
      rowDiv.appendChild(addBtn);
      resultsContainer.appendChild(rowDiv);
    });
  } catch (error) {
    console.error("Frontend Fetch Error:", error);
    resultsContainer.innerHTML =
      "Error communicating with the prediction engine.";
  }
});

// --- CHOICE LIST CONTROLLER ---

// Change from const to let so we can modify the array seamlessly
let finalChoiceList = [];

// 1. Core function to draw the list on the screen
function renderChoiceList() {
  const choiceContainer = document.getElementById("choiceListContainer");
  const exportBtn = document.getElementById("exportBtn");

  // If the list is empty, display the default placeholder text
  if (finalChoiceList.length === 0) {
    choiceContainer.innerHTML =
      'No choices added yet. Click "Add to List" on your predicted colleges.';
    exportBtn.style.display = "none";
    return;
  }

  exportBtn.style.display = "block";
  choiceContainer.innerHTML = ""; // Clear old list before re-rendering

  finalChoiceList.forEach((item, index) => {
    const itemDiv = document.createElement("div");
    itemDiv.className = "choice-item";
    itemDiv.style.padding = "0.75rem 0.5rem";
    itemDiv.style.borderBottom = "1px solid #eee";

    // Check if item is at the absolute top or bottom of the list
    const isFirst = index === 0;
    const isLast = index === finalChoiceList.length - 1;

    itemDiv.innerHTML = `
            <span style="font-size: 0.95rem;"><strong>${index + 1}.</strong> ${item}</span>
            <div style="display: flex; gap: 4px;">
                <!-- Move Up Button -->
                <button onclick="moveItemUp(${index})" 
                        style="width: auto; margin: 0; padding: 4px 10px; background: #666;" 
                        ${isFirst ? 'disabled style="opacity: 0.3; cursor: not-allowed;"' : ""}>
                    ▲
                </button>
                
                <!-- Move Down Button -->
                <button onclick="moveItemDown(${index})" 
                        style="width: auto; margin: 0; padding: 4px 10px; background: #666;" 
                        ${isLast ? 'disabled style="opacity: 0.3; cursor: not-allowed;"' : ""}>
                    ▼
                </button>
                
                <!-- Delete Button -->
                <button onclick="removeItem(${index})" 
                        style="width: auto; margin: 0; padding: 4px 10px; background: #d93025;">
                    ✕
                </button>
            </div>
        `;
    choiceContainer.appendChild(itemDiv);
  });
}

// 2. Add an option to the list
function addToChoiceList(college, branch) {
  const signature = `${college} - ${branch}`;

  if (finalChoiceList.includes(signature)) {
    showToast("⚠️ This choice is already in your preference list!", true);
    return;
  }

  finalChoiceList.push(signature);
  renderChoiceList(); // Re-draw list
  showToast("✅ Added to your choice list");
}

// 3. Swap the item with the one ABOVE it
function moveItemUp(index) {
  if (index === 0) return; // Can't move the top item up

  // Classic array swap using a temporary variable
  const temp = finalChoiceList[index];
  finalChoiceList[index] = finalChoiceList[index - 1];
  finalChoiceList[index - 1] = temp;

  renderChoiceList(); // Re-draw list with new positions
}

// 4. Swap the item with the one BELOW it
function moveItemDown(index) {
  if (index === finalChoiceList.length - 1) return; // Can't move the bottom item down

  // Classic array swap
  const temp = finalChoiceList[index];
  finalChoiceList[index] = finalChoiceList[index + 1];
  finalChoiceList[index + 1] = temp;

  renderChoiceList(); // Re-draw list with new positions
}

// 5. Remove an item entirely if you change your mind
function removeItem(index) {
  finalChoiceList.splice(index, 1); // Delete 1 item at specified index
  renderChoiceList(); // Re-draw list
}

// --- TOAST NOTIFICATION CONTROLLER ---
function showToast(message, isError = false) {
  // 1. Create the notification element
  const toast = document.createElement("div");
  toast.innerText = message;

  // 2. Style the toast dynamically
  toast.style.position = "fixed";
  toast.style.bottom = "20px";
  toast.style.right = "20px";
  toast.style.padding = "12px 24px";
  toast.style.borderRadius = "6px";
  toast.style.color = "white";
  toast.style.fontWeight = "bold";
  toast.style.fontSize = "0.95rem";
  toast.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.15)";
  toast.style.zIndex = "10000";
  toast.style.transition = "all 0.3s ease";
  toast.style.opacity = "0";
  toast.style.transform = "translateY(20px)";

  // Use an elegant green for success, or a sharp red for warnings/errors
  toast.style.background = isError ? "#d93025" : "#137333";

  // Append to the screen
  document.body.appendChild(toast);

  // 3. Trigger the entry animation (fade in & slide up)
  setTimeout(() => {
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";
  }, 10);

  // 4. Automatically fade out and destroy the element after 2.5 seconds
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(20px)";

    // Wait for the fade animation to finish before removing from DOM
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 2500);
}

function exportChoiceList() {
  if (finalChoiceList.length === 0) {
    showToast("⚠️ Your list is empty!", true);
    return;
  }

  let fileContent = "MY AKTU CHOICE FILLING PRIORITY LIST\n";
  fileContent += "======================================\n\n";

  finalChoiceList.forEach((item, index) => {
    fileContent += `Choice ${index + 1}: ${item}\n`;
  });

  fileContent += "\n========================================\n";
  fileContent += "Generated by My AKTU Predictor by AV";

  const blob = new Blob([fileContent], { type: "text/plain" });

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "AKTU_Choice_List.txt";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showToast("✅ File downloaded successfully!");
}
