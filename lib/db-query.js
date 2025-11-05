const { Client } = require("pg"); 

const logQuery = (statement, parameters) => {
  let timeStamp = new Date();
  let formattedTimeStamp = timeStamp.toString().substring(4, 24);
  console.log(formattedTimeStamp, statement, parameters);
}
 
module.exports = {
  async dbQuery(statement, ...parameters) {
    let client = new Client({ database: "shoppingApp" });

    await client.connect();
    let result = await client.query(statement, parameters);
    logQuery(statement, parameters);
    await client.end();

    return result;
  }
}