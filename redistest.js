const {createClient} = require('redis');
const client = createClient();
async function run() {
    await client.connect();
    await client.set("test", "Cryptara is working!");
    const value = await client.get("test");
    console.log(value);  
}
run()