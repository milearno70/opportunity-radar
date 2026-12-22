const jwt=require('jsonwebtoken'); const pool=require('../db/pool');
async function optionalAuth(req,res,next){ const header=req.headers.authorization||''; const token=header.startsWith('Bearer ')?header.slice(7):null; if(!token)return next(); try{const p=jwt.verify(token,process.env.JWT_SECRET); const q=await pool.query('SELECT id,name,email,role FROM users WHERE id=$1 AND (password_changed_at IS NULL OR floor(extract(epoch FROM password_changed_at))<=$2)',[p.sub,p.iat]); req.user=q.rows[0]||null;}catch{} next(); }
function requireAuth(req,res,next){ if(!req.user)return res.status(401).json({error:'AUTH_REQUIRED',message:'Bu əməliyyat üçün daxil olun.'}); next(); }
function requireRole(...roles){return (req,res,next)=>{if(!req.user)return res.status(401).json({error:'AUTH_REQUIRED'});if(!roles.includes(req.user.role))return res.status(403).json({error:'FORBIDDEN',message:'Bu əməliyyat üçün icazəniz yoxdur.'});next();};}
module.exports={optionalAuth,requireAuth,requireRole};
