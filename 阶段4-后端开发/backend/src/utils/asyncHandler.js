/**
 * asyncHandler - 统一异步错误处理
 * 包裹 async controller 函数，自动捕获异常并传递给全局错误处理中间件
 * 消除每个 controller 函数中重复的 try-catch 样板代码
 * 
 * @param {Function} fn - async (req, res, next) => {} 
 * @returns {Function} Express 中间件
 * 
 * @example
 * // 旧写法（每个函数都要 try-catch）：
 * exports.getList = async (req, res) => {
 *   try { ... } catch (error) { res.status(500).json(...) }
 * };
 * 
 * // 新写法：
 * exports.getList = asyncHandler(async (req, res) => {
 *   // 直接写业务逻辑，异常自动传递到全局错误处理
 * });
 */
const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
