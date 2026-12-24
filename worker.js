/**
 * =============================================================================
 * Cloudflare Worker: Ecig销售数据全自动生成中心
 * 
 * 核心能力：
 * 1. Scheduled (Cron Trigger): 每天早上 09:00 (北京时间) 自动唤醒，按复购冷却挑选客户生成今日数据
 * 2. REST API: 为前端看板提供流水查询、月份汇总、批量生成录入、客户库管理
 * 3. 极速响应：基于 Cloudflare D1 (Serverless SQLite)，全球毫秒级延迟
 * =============================================================================
 */

// 默认 77 位客户数据 (用于一键重置或首次自愈)
const DEFAULT_CUSTOMERS = [
  {"name": "柴华", "id_card": "522724198808230036", "phone": "15885444299"},
  {"name": "李大军", "id_card": "522724198908150041", "phone": "18908548877"},
  {"name": "陈冰", "id_card": "522701197808094103", "phone": "18285418728"},
  {"name": "杨小琴", "id_card": "522724197808230036", "phone": "13908544852"},
  {"name": "王勇", "id_card": "52272419790910005X", "phone": "18685129048"},
  {"name": "陈红粉", "id_card": "52272419820110482X", "phone": "18585447112"},
  {"name": "覃春燕", "id_card": "522724197802040026", "phone": "18084226987"},
  {"name": "杨军武", "id_card": "522724197407230022", "phone": "18608549968"},
  {"name": "袁萍卉", "id_card": "522724199608300032", "phone": "18985442231"},
  {"name": "陈霞", "id_card": "522724199406230222", "phone": "13885454092"},
  {"name": "方林宗", "id_card": "511023197801156715", "phone": "15885550950"},
  {"name": "赵林", "id_card": "522724198707037224", "phone": "18785471590"},
  {"name": "张敏", "id_card": "522724198302070020", "phone": "18084226583"},
  {"name": "杨琴", "id_card": "522724197806190021", "phone": "13098547027"},
  {"name": "王红", "id_card": "522724199909100022", "phone": "18085450015"},
  {"name": "杨艳", "id_card": "522724197802150032", "phone": "18984647317"},
  {"name": "柴银莲", "id_card": "522724196802262505", "phone": "13595434539"},
  {"name": "李宁", "id_card": "450921198509012903", "phone": "15885550950"},
  {"name": "杨文学", "id_card": "52272419581101001X", "phone": "15348629030"},
  {"name": "王波杰", "id_card": "522724198403319666", "phone": "13808541098"},
  {"name": "周秀英", "id_card": "52272419920708803X", "phone": "13885449241"},
  {"name": "王伟刚", "id_card": "522724199902173145", "phone": "18008548829"},
  {"name": "刘静帅", "id_card": "522724197504113335", "phone": "18085440782"},
  {"name": "赵芳宇", "id_card": "522724199405070173", "phone": "13885444240"},
  {"name": "吴波瑶", "id_card": "522724198408103346", "phone": "13985443414"},
  {"name": "张静", "id_card": "522724197208070923", "phone": "18085440800"},
  {"name": "周丽梅", "id_card": "522724200108280908", "phone": "18008548054"},
  {"name": "黄强梅", "id_card": "522724199706206557", "phone": "18008549003"},
  {"name": "王敏杰", "id_card": "522724196305312042", "phone": "18608542496"},
  {"name": "吴强鹏", "id_card": "522724197108122585", "phone": "13885442087"},
  {"name": "黄强峰", "id_card": "522724199705307094", "phone": "18085445628"},
  {"name": "刘伟峰", "id_card": "522724198010189961", "phone": "13885442240"},
  {"name": "李芳欣", "id_card": "522724199801069423", "phone": "13908543848"},
  {"name": "陈波", "id_card": "522724197501310742", "phone": "13808540812"},
  {"name": "李强", "id_card": "522724200311103255", "phone": "13808549381"},
  {"name": "黄军", "id_card": "522724200210041918", "phone": "13885443377"},
  {"name": "周芳", "id_card": "522724200209111544", "phone": "18085442458"},
  {"name": "周芳欣", "id_card": "522724197612104895", "phone": "13985449565"},
  {"name": "王军", "id_card": "522724196906293210", "phone": "13885442800"},
  {"name": "陈静欣", "id_card": "522724199003300402", "phone": "18685446499"},
  {"name": "王敏杰", "id_card": "522724196111029531", "phone": "13908543365"},
  {"name": "赵军宇", "id_card": "522724197611079414", "phone": "18685445004"},
  {"name": "王波帅", "id_card": "522724198711090196", "phone": "18685443195"},
  {"name": "赵静琪", "id_card": "522724197102236353", "phone": "13885443585"},
  {"name": "杨静鹏", "id_card": "522724198703177026", "phone": "18685449966"},
  {"name": "王军", "id_card": "522724197405130667", "phone": "13885445008"},
  {"name": "黄强", "id_card": "522724196308122865", "phone": "13985441596"},
  {"name": "刘静琪", "id_card": "522724198212265925", "phone": "13808541631"},
  {"name": "李敏梅", "id_card": "522724198612188095", "phone": "18685440115"},
  {"name": "陈伟", "id_card": "522724197810312220", "phone": "18608546562"},
  {"name": "李丽", "id_card": "522724199510190743", "phone": "18608542477"},
  {"name": "周强瑶", "id_card": "522724199502162231", "phone": "13885448505"},
  {"name": "周波欣", "id_card": "522724199007136630", "phone": "18008540568"},
  {"name": "吴芳峰", "id_card": "522724196701230017", "phone": "18685443899"},
  {"name": "陈静峰", "id_card": "522724198211123914", "phone": "18685442843"},
  {"name": "张静", "id_card": "522724196805219053", "phone": "18685449725"},
  {"name": "周波刚", "id_card": "522724197706181932", "phone": "13985440583"},
  {"name": "王娜", "id_card": "522724198706137551", "phone": "13908545689"},
  {"name": "赵波鹏", "id_card": "522724196812311079", "phone": "18608545649"},
  {"name": "吴秀英", "id_card": "522724198706301008", "phone": "18685442497"},
  {"name": "吴秀英", "id_card": "52272419970305142X", "phone": "18085446918"},
  {"name": "黄丽", "id_card": "52272419670826099X", "phone": "18685442545"},
  {"name": "周军梅", "id_card": "522724197010072268", "phone": "13808543241"},
  {"name": "杨波刚", "id_card": "522724197405084490", "phone": "18685444567"},
  {"name": "周芳峰", "id_card": "52272419851115304X", "phone": "18685444909"},
  {"name": "李伟瑶", "id_card": "522724196108133956", "phone": "18685442376"},
  {"name": "赵丽", "id_card": "522724198610236482", "phone": "18008547860"},
  {"name": "杨强", "id_card": "522724197505255772", "phone": "13808540627"},
  {"name": "吴强刚", "id_card": "522724199009121542", "phone": "18608548486"},
  {"name": "王素芳", "id_card": "522724200301270027", "phone": "14785899757"},
  {"name": "杨雪锋", "id_card": "522724199203180210", "phone": "13678549166"},
  {"name": "周杨", "id_card": "522724198110010023", "phone": "13585447895"},
  {"name": "张芳", "id_card": "522724198801118224", "phone": "18608547807"},
  {"name": "李天梦", "id_card": "522724199009070026", "phone": "15985550740"},
  {"name": "朱维艳", "id_card": "522724198608114428", "phone": "13885444012"},
  {"name": "李秀", "id_card": "52272419820824002X", "phone": "18185411316"},
  {"name": "陈敏琪", "id_card": "511028198608181027", "phone": "13885449005"}
];

// 获取北京时间当前日期字符串 (YYYY.MM.DD)
function getBeijingDateStr(offsetDays = 0) {
  const now = new Date();
  const beijingTime = new Date(now.getTime() + 8 * 3600 * 1000 + offsetDays * 86400 * 1000);
  const y = beijingTime.getUTCFullYear();
  const m = String(beijingTime.getUTCMonth() + 1).padStart(2, '0');
  const d = String(beijingTime.getUTCDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

// 核心业务：自动出单算法 (复购冷却机制)
async function generateDailyRecord(db, targetDateStr, forceReplace = false) {
  if (!db) throw new Error("Database binding 'DB' is missing");

  // 1. 检查目标日期是否已有记录
  const existing = await db.prepare(
    "SELECT id, customer_name, id_card, phone, record_date FROM sales_records WHERE record_date = ?"
  ).bind(targetDateStr).first();

  if (existing && !forceReplace) {
    return { created: false, message: "该日期已有记录", record: existing };
  }

  // 2. 获取复购冷却天数 (默认 7 天)
  let minIntervalDays = 7;
  try {
    const setting = await db.prepare("SELECT value FROM app_settings WHERE key = 'min_interval_days'").first();
    if (setting) minIntervalDays = parseInt(setting.value, 10) || 7;
  } catch (e) {}

  // 3. 确保客户表有数据，若空则自动自愈初始化
  let customers = (await db.prepare("SELECT name, id_card, phone FROM customers").all()).results;
  if (!customers || customers.length === 0) {
    const stmts = DEFAULT_CUSTOMERS.map(c => 
      db.prepare("INSERT OR IGNORE INTO customers (name, id_card, phone) VALUES (?, ?, ?)")
        .bind(c.name, c.id_card, c.phone)
    );
    await db.batch(stmts);
    customers = DEFAULT_CUSTOMERS;
  }

  // 4. 查询每个客户最近一次购买记录
  const lastPurchases = (await db.prepare(
    "SELECT id_card, MAX(record_date) as last_date FROM sales_records GROUP BY id_card"
  ).all()).results;
  const lastPurchaseMap = {};
  lastPurchases.forEach(p => {
    lastPurchaseMap[p.id_card] = p.last_date;
  });

  // 5. 过滤出符合冷却间隔的客户
  const targetTime = new Date(targetDateStr.replace(/\./g, '-') + 'T00:00:00Z').getTime();
  const eligible = [];
  const allWithDiff = [];

  for (const c of customers) {
    const lastStr = lastPurchaseMap[c.id_card];
    if (!lastStr) {
      // 从未购买过，优先级最高
      eligible.push(c);
      allWithDiff.push({ customer: c, diffDays: 9999 });
    } else {
      const lastTime = new Date(lastStr.replace(/\./g, '-') + 'T00:00:00Z').getTime();
      const diffDays = Math.floor((targetTime - lastTime) / (86400 * 1000));
      allWithDiff.push({ customer: c, diffDays });
      if (diffDays >= minIntervalDays) {
        eligible.push(c);
      }
    }
  }

  // 6. 随机选择客户（若全部都在冷却中，则退化选择距离上次最久的那位）
  let chosen = null;
  if (eligible.length > 0) {
    chosen = eligible[Math.floor(Math.random() * eligible.length)];
  } else {
    allWithDiff.sort((a, b) => b.diffDays - a.diffDays);
    chosen = allWithDiff[0].customer;
  }

  // 7. 写入数据库
  if (existing && forceReplace) {
    await db.prepare(
      "UPDATE sales_records SET customer_name = ?, id_card = ?, phone = ? WHERE id = ?"
    ).bind(chosen.name, chosen.id_card, chosen.phone, existing.id).run();
  } else {
    await db.prepare(
      "INSERT INTO sales_records (record_date, customer_name, id_card, phone) VALUES (?, ?, ?, ?)"
    ).bind(targetDateStr, chosen.name, chosen.id_card, chosen.phone).run();
  }

  const latest = await db.prepare(
    "SELECT id, customer_name, id_card, phone, record_date FROM sales_records WHERE record_date = ? ORDER BY id DESC LIMIT 1"
  ).bind(targetDateStr).first();

  return { created: true, message: "成功出单", record: latest };
}

// 统一 JSON 响应辅助函数 (内置 CORS 支持)
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}

// =============================================================================
// Cloudflare Worker 主逻辑出口
// =============================================================================
export default {
  /**
   * 定时任务处理：每天 UTC 01:00 (北京时间 09:00) 自动执行
   */
  async scheduled(event, env, ctx) {
    console.log("[Cron Trigger] 开始执行每日全自动出单检查...");
    try {
      const todayStr = getBeijingDateStr(0);
      const res = await generateDailyRecord(env.DB, todayStr, false);
      console.log(`[Cron Trigger] 完成: 日期 ${todayStr}, 结果: ${res.message}`, res.record);
    } catch (err) {
      console.error("[Cron Trigger Error]", err);
    }
  },

  /**
   * HTTP 请求处理：API 路由与前端静态服务
   */
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 处理 OPTIONS 预检请求
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization"
        }
      });
    }

    const path = url.pathname;

    // -------------------------------------------------------------------------
    // API 路由分发
    // -------------------------------------------------------------------------
    try {
      // 1. 系统状态与今日简报
      if (path === "/api/status") {
        const todayStr = getBeijingDateStr(0);
        let todayRecord = null;
        let totalCount = 0;
        let customerCount = 0;

        if (env.DB) {
          todayRecord = await env.DB.prepare(
            "SELECT id, customer_name, id_card, phone, record_date FROM sales_records WHERE record_date = ? LIMIT 1"
          ).bind(todayStr).first();

          const countRow = await env.DB.prepare("SELECT COUNT(*) as c FROM sales_records").first();
          totalCount = countRow ? countRow.c : 0;

          const custRow = await env.DB.prepare("SELECT COUNT(*) as c FROM customers").first();
          customerCount = custRow ? custRow.c : 0;
        }

        return jsonResponse({
          status: "online",
          mode: env.DB ? "cloudflare-d1" : "no-db-binding",
          beijingTime: new Date(new Date().getTime() + 8 * 3600 * 1000).toISOString(),
          todayStr,
          todayGenerated: !!todayRecord,
          todayRecord,
          stats: {
            totalRecords: totalCount,
            customerCount
          }
        });
      }

      // 2. 按月查询销售流水: /api/records?month=YYYY-MM
      if (path === "/api/records" && request.method === "GET") {
        const monthParam = url.searchParams.get("month"); // 例如 2026-09 或 2026.09
        if (!env.DB) return jsonResponse({ records: [] });

        let query = "SELECT id, record_date, customer_name, id_card, phone FROM sales_records ";
        let params = [];

        if (monthParam) {
          const prefix = monthParam.replace(/-/g, '.') + '%';
          query += "WHERE record_date LIKE ? ";
          params.push(prefix);
        }

        query += "ORDER BY record_date ASC, id ASC";
        const rows = (await env.DB.prepare(query).bind(...params).all()).results;

        return jsonResponse({ records: rows || [] });
      }

      // 3. 手动触发/重新生成今日数据: POST /api/trigger-today
      if (path === "/api/trigger-today" && request.method === "POST") {
        const todayStr = getBeijingDateStr(0);
        const body = await request.json().catch(() => ({}));
        const force = !!body.force;
        const result = await generateDailyRecord(env.DB, todayStr, force);
        return jsonResponse(result);
      }

      // 4. 批量保存销售记录: POST /api/records/batch
      if (path === "/api/records/batch" && request.method === "POST") {
        const body = await request.json();
        const records = body.records || [];
        if (!Array.isArray(records) || records.length === 0) {
          return jsonResponse({ error: "No records provided" }, 400);
        }

        if (body.clearTargetMonth && body.targetMonth) {
          const prefix = body.targetMonth.replace(/-/g, '.') + '%';
          await env.DB.prepare("DELETE FROM sales_records WHERE record_date LIKE ?").bind(prefix).run();
        }

        // 分批批量插入
        const chunkSize = 50;
        for (let i = 0; i < records.length; i += chunkSize) {
          const chunk = records.slice(i, i + chunkSize);
          const stmts = chunk.map(r => 
            env.DB.prepare(
              "INSERT INTO sales_records (record_date, customer_name, id_card, phone) VALUES (?, ?, ?, ?)"
            ).bind(r.日期 || r.record_date, r.消费者姓名 || r.customer_name, r.身份证号 || r.id_card, r.联系电话 || r.phone)
          );
          await env.DB.batch(stmts);
        }

        return jsonResponse({ success: true, count: records.length });
      }

      // 5. 删除指定单条销售记录: DELETE /api/records/:id
      if (path.startsWith("/api/records/") && request.method === "DELETE") {
        const id = path.split("/").pop();
        await env.DB.prepare("DELETE FROM sales_records WHERE id = ?").bind(id).run();
        return jsonResponse({ success: true });
      }

      // 6. 获取客户列表与购买指标: GET /api/customers
      if (path === "/api/customers" && request.method === "GET") {
        if (!env.DB) return jsonResponse({ customers: DEFAULT_CUSTOMERS });

        const query = `
          SELECT c.id, c.name, c.id_card, c.phone,
                 COUNT(s.id) as buy_count,
                 MAX(s.record_date) as last_purchase
          FROM customers c
          LEFT JOIN sales_records s ON c.id_card = s.id_card
          GROUP BY c.id
          ORDER BY c.id ASC
        `;
        const list = (await env.DB.prepare(query).all()).results;
        return jsonResponse({ customers: list || [] });
      }

      // 7. 新增或批量录入客户: POST /api/customers
      if (path === "/api/customers" && request.method === "POST") {
        const body = await request.json();
        const list = Array.isArray(body) ? body : [body];

        const stmts = list.map(c => 
          env.DB.prepare(
            "INSERT OR REPLACE INTO customers (name, id_card, phone) VALUES (?, ?, ?)"
          ).bind(c.name || c.姓名, c.id_card || c.身份证号, c.phone || c.联系电话)
        );
        await env.DB.batch(stmts);
        return jsonResponse({ success: true, count: list.length });
      }

      // 8. 重置客户库为默认 77 位: POST /api/customers/reset
      if (path === "/api/customers/reset" && request.method === "POST") {
        await env.DB.prepare("DELETE FROM customers").run();
        const stmts = DEFAULT_CUSTOMERS.map(c => 
          env.DB.prepare("INSERT INTO customers (name, id_card, phone) VALUES (?, ?, ?)").bind(c.name, c.id_card, c.phone)
        );
        await env.DB.batch(stmts);
        return jsonResponse({ success: true, count: DEFAULT_CUSTOMERS.length });
      }

      // 9. 删除单个客户: DELETE /api/customers/:id
      if (path.startsWith("/api/customers/") && request.method === "DELETE") {
        const id = path.split("/").pop();
        await env.DB.prepare("DELETE FROM customers WHERE id = ?").bind(id).run();
        return jsonResponse({ success: true });
      }

      // 10. 保存系统配置: POST /api/settings
      if (path === "/api/settings" && request.method === "POST") {
        const body = await request.json();
        if (body.min_interval_days) {
          await env.DB.prepare(
            "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('min_interval_days', ?)"
          ).bind(String(body.min_interval_days)).run();
        }
        return jsonResponse({ success: true });
      }

      // 11. 如果绑定了静态资产 (Cloudflare Pages 或 Worker Assets)，自动代理转发
      if (env.ASSETS) {
        return await env.ASSETS.fetch(request);
      }

      // 默认 fallback
      return new Response("Ecig Sales Generator API is Running. Connect to index.html frontend.", {
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });

    } catch (err) {
      console.error("[API Error]", err);
      return jsonResponse({ error: err.message }, 500);
    }
  }
};
