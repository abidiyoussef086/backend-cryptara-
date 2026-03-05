const {redisClient} = require("../config/redis");
async function addBuyOrder(order) {
 await redisClient.lPush("buyOrders", JSON.stringify(order));   
}
async function getBuyOrders() {
    const orders = await redisClient.lRange("buyOrders", 0, -1);
    return orders.map(order => JSON.parse(order));
}