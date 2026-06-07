const { error } = require("console");
const express = require("express");
const fs = require("fs");
const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(express.static("public"));

const cutoffData = JSON.parse(
  fs.readFileSync("./aktu_cutoffs_master.json", "utf8"),
);

app.post("/api/predict", (req, res) => {
  const { rank, category, year } = req.body;

  if (!rank || !category || !year) {
    return res
      .status(400)
      .json({ error: "Please provide both a rank, year and a category." });
  }

  const userRank = parseInt(rank, 10);
  const userCategory = category.toUpperCase();

  // 1. Create a flat array to hold all eligible options
  let flatPredictions = [];

  cutoffData.forEach((college) => {
    college.programs.forEach((program) => {
      const closingRank = program.categoryCutoffs[userCategory]?.[year];

      // Add a 15,000 rank buffer to allow for "Low Chance" colleges
      if (closingRank && userRank <= closingRank + 15000) {
        // Categorize the probability based on rank difference
        let chance = "High Chance (Safe)";

        if (userRank > closingRank) {
          // User rank is WORSE than cutoff, but within 15k
          chance = "Low Chance (Ambitious)";
        } else if (closingRank - userRank <= 15000) {
          // User rank is BETTER than cutoff, but close to the edge
          chance = "Medium Chance (Borderline)";
        }

        flatPredictions.push({
          collegeName: college.instituteName,
          branch: program.branch,
          quota: program.quota,
          closingRank: closingRank,
          admissionChance: chance,
        });
      }
    });
  });

  // 2. CRUCIAL STEP: Sort the array from lowest closing rank to highest
  // JavaScript sort compares two items (a and b).
  // Subtracting a from b orders them in ascending order (lowest numbers first).
  flatPredictions.sort((a, b) => a.closingRank - b.closingRank);

  // 3. Send the beautifully ordered list back to the frontend
  res.json({
    totalCollegesFound: flatPredictions.length,
    results: flatPredictions,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Prediction backend running at http://localhost:${PORT}`);
});
