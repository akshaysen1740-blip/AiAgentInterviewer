import fs from "fs";
import axios from "axios";
 
// 🔹 CONFIG
const INSTANCE = "https://dev249379.service-now.com";
const USERNAME = "admin";
const PASSWORD = "sm!AS@fjIW52";
const PROPERTY_NAME = "agentic-ai";
 
// 🔹 Read built file
const html = fs.readFileSync("./dist/index.html", "utf8");
 
async function deploy() {
  try {
    // 1️⃣ Get property sys_id
    const res = await axios.get(
      `${INSTANCE}/api/now/table/sys_properties?sysparm_query=name=${PROPERTY_NAME}`,
      {
        auth: { username: USERNAME, password: PASSWORD },
      }
    );
 
    if (!res.data.result.length) {
      throw new Error("System property not found!");
    }
 
    const sys_id = res.data.result[0].sys_id;
 
    // 2️⃣ Update property
    await axios.patch(
      `${INSTANCE}/api/now/table/sys_properties/${sys_id}`,
      { value: html },
      {
        auth: { username: USERNAME, password: PASSWORD },
      }
    );
 
    console.log("✅ Deployment successful!");
  } catch (err) {
    console.error("❌ Deployment failed:", err. Message);
  }
}
 
deploy();