const fs = require("fs");
const csv = require("csv-parser");
const { resolve } = require("dns");

const YEARS = ["2023", "2024", "2025"];
const OUTPUT_FILE = "aktu_cutoffs_master.json";
const collegesMap = {};

console.log("Building the Multi-Year Master Database...");

function parseYearData(year) {
  return new Promise((resolve, reject) => {
    const filePath = `./data/cutoff_${year}.csv`;

    if (!fs.existsSync(filePath)) {
      console.log(`⚠️ Missing ${filePath}, skipping...`);
      return resolve();
    }

    console.log(`Crunching ${year} data...`);

    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (row) => {
        const institute = row["Institute"];
        const branch = row["Program"];
        const quota = row["Quota"];
        const category = row["Category"];
        const gender = row["Gender"];
        const closingRank = parseInt(row["ClosingRank"], 10);

        if (!institute || !branch || isNaN(closingRank)) return;
        if (gender && gender.toLowerCase().includes("female only")) return;

        if (!collegesMap[institute]) {
          collegesMap[institute] = { instituteName: institute, programs: {} };
        }
        if (!collegesMap[institute].programs[branch]) {
          collegesMap[institute].programs[branch] = {
            branch,
            quota,
            categoryCutoffs: {},
          };
        }
        if (
          !collegesMap[institute].programs[branch].categoryCutoffs[category]
        ) {
          collegesMap[institute].programs[branch].categoryCutoffs[category] =
            {};
        }

        collegesMap[institute].programs[branch].categoryCutoffs[category][
          year
        ] = closingRank;
      })
      .on("end", resolve)
      .on("error", reject);
  });
}

async function buidlDatabase() {
  for (let year of YEARS) {
    await parseYearData(year);
  }

  const finalDataArray = Object.values(collegesMap).map((college) => {
    return {
      instituteName: college.instituteName,
      programs: Object.values(college.programs),
    };
  });

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(finalDataArray, null, 2));
  console.log(
    `\n✅ Success! Master Database generated with ${finalDataArray.length} colleges.`,
  );
}

buidlDatabase();
