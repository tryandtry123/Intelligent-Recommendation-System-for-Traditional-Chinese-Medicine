/**
 * 问诊订单路由模块 (Orders Routes)
 *
 * 挂载路径：/api/orders
 * 所有接口均需登录鉴权。
 */
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/', orderController.createOrder);
router.get('/my', orderController.getMyOrders);
router.get('/:id', orderController.getOrderById);
router.post('/:id/pay', orderController.payOrder);
router.post('/:id/cancel', orderController.cancelOrder);
router.post('/:id/refund', orderController.refundOrder);

module.exports = router;
