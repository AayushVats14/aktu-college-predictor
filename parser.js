const fs = require("fs");
const csv = require("csv-parser");
const { error } = require("console");

const CSV_FILE = "./data/cutoff_2024.csv";
const OUTPUT_FILE = "aktu_cutoffs_2024.json";

const collegesMap = {};
console.log("Crunching the 2024 MVP data....");

fs.createReadStream(CSV_FILE)
  .pipe(csv())
  .on("data", (row) => {
    const institute = row["Institute"];
    const branch = row["Program"];
    const quota = row["Quota"];
    const category = row["Category"];
    const gender = row["Gender"];
    const openingRank = parseInt(row["OpeningRank"], 10);
    const closingRank = parseInt(row["ClosingRank"], 10);

    if (!institute || !branch || isNaN(closingRank)) return;
    if (gender && gender.toLowerCase().includes("female only")) return;

    if (!collegesMap[institute]) {
      collegesMap[institute] = {
        instituteName: institute,
        programs: {},
      };
    }

    if (!collegesMap[institute].programs[branch]) {
      collegesMap[institute].programs[branch] = {
        branch: branch,
        quota: quota,
        categoryCutoffs: {},
      };
    }

    collegesMap[institute].programs[branch].categoryCutoffs[category] = {
      opening: openingRank,
      closing: closingRank,
    };
  })
  .on("end", () => {
    const finalDataArray = Object.values(collegesMap).map((college) => {
      return {
        instituteName: college.instituteName,
        programs: Object.values(college.programs),
      };
    });

    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(finalDataArray, null, 2));
    console.log(`\n✅ Success! 2024 Data perfectly structured.`);
    console.log(`Total unique colleges parsed: ${finalDataArray.length}\n`);
  })
  .on("error", (error) => {
    console.error("An error occurred during parsing:", error);
  });
