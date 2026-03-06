const { google } = require("googleapis");

const getGoogleSheetsClient = async () => {
  try {
    const auth = new google.auth.JWT({
      email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });

    const sheets = google.sheets({ version: "v4", auth });
    return sheets;
  } catch (error) {
    console.error("Google Sheets auth error:", error.message);
    return null;
  }
};

const appendToGoogleSheet = async (policyData) => {
  try {
    const sheets = await getGoogleSheetsClient();
    if (!sheets) {
      console.log("⚠️ Google Sheets not configured, skipping sync");
      return false;
    }

    const spreadsheetId = process.env.GOOGLE_SHEET_ID;

    // Format date helper
    const formatDate = (date) => {
      return new Date(date).toLocaleDateString("en-IN");
    };

    const row = [
      policyData.customerName,
      policyData.number,
      policyData.registrationNumber,
      policyData.policyNumber,
      formatDate(policyData.policyStartDate),
      formatDate(policyData.policyEndDate),
      policyData.vehicleType,
      policyData.premium,
      new Date().toLocaleDateString("en-IN"), // Date added
    ];

    // Check if header row exists, if not add it
    const headerCheck = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Sheet1!A1:I1",
    });

    if (
      !headerCheck.data.values ||
      headerCheck.data.values.length === 0
    ) {
      // Add header row first
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: "Sheet1!A1:I1",
        valueInputOption: "RAW",
        requestBody: {
          values: [
            [
              "Customer Name",
              "Number",
              "Registration No.",
              "Policy Number",
              "Start Date",
              "End Date",
              "Vehicle Type",
              "Premium (₹)",
              "Date Added",
            ],
          ],
        },
      });
    }

    // Append the data row
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Sheet1!A:I",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [row],
      },
    });

    console.log("✅ Synced to Google Sheets");
    return true;
  } catch (error) {
    console.error("❌ Google Sheets sync error:", error.message);
    return false;
  }
};

module.exports = { appendToGoogleSheet };
