# QQ 邮箱注册验证实现文档

> 本文是一份独立的功能实现说明，可交给另一台电脑上的队友执行。
> 功能目标：用户注册时通过 QQ 邮箱接收验证码，验证成功后才允许登录或使用完整功能。

## 1. 功能范围

### 必须实现

1. 注册时填写邮箱、密码和确认密码。
2. 后端校验邮箱格式、密码强度和邮箱是否已注册。
3. 生成 6 位邮箱验证码。
4. 使用指定 QQ 邮箱的 SMTP 服务发送验证码。
5. 验证码默认 10 分钟有效。
6. 验证成功后将用户标记为已验证。
7. 支持重新发送验证码。
8. 限制发送频率和错误尝试次数。
9. 未验证账号不能正常登录。

### 推荐实现

- 验证码只保存哈希值，不保存明文。
- 邮件账号、授权码放在环境变量中。
- 注册成功后先创建“未验证用户”，验证成功后再允许完整使用功能。
- 邮件正文同时提供验证码和验证说明。

## 2. QQ 邮箱准备

在作为发件箱的 QQ 邮箱中完成以下设置：

1. 登录 QQ 邮箱网页版。
2. 打开“设置”。
3. 找到“账户”或“账号与安全”。
4. 开启 POP3/IMAP/SMTP 服务中的 SMTP 功能。
5. 生成 SMTP 授权码。

程序登录 SMTP 时使用“授权码”，不要使用 QQ 登录密码。

常用配置：

```env
MAIL_HOST=smtp.qq.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=your-account@qq.com
MAIL_PASSWORD=your-smtp-authorization-code
MAIL_FROM=your-account@qq.com
```

如果项目使用 587 端口，则使用 STARTTLS，并将 `MAIL_SECURE` 配置为 `false`，具体以所选邮件库的配置方式为准。

## 3. 数据库设计

在用户表中增加：

```sql
ALTER TABLE users
ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN email_verify_code_hash VARCHAR(255),
ADD COLUMN email_verify_expires_at TIMESTAMP NULL,
ADD COLUMN email_verify_attempts INT NOT NULL DEFAULT 0,
ADD COLUMN email_verify_last_sent_at TIMESTAMP NULL;
```

如果用户表还没有邮箱唯一约束，应增加：

```sql
CREATE UNIQUE INDEX users_email_unique ON users(email);
```

字段说明：

| 字段 | 作用 |
| --- | --- |
| `email_verified` | 邮箱是否已经验证 |
| `email_verify_code_hash` | 验证码哈希 |
| `email_verify_expires_at` | 验证码过期时间 |
| `email_verify_attempts` | 当前验证码错误次数 |
| `email_verify_last_sent_at` | 最近一次发送时间 |

## 4. API 设计

### 注册并发送验证码

```http
POST /api/auth/register
Content-Type: application/json
```

请求：

```json
{
  "email": "user@example.com",
  "password": "strong-password",
  "passwordConfirm": "strong-password"
}
```

成功响应：

```json
{
  "ok": true,
  "message": "验证码已发送",
  "email": "u***@example.com",
  "expiresIn": 600
}
```

接口行为：

1. 校验邮箱格式。
2. 校验密码长度和确认密码。
3. 检查邮箱是否已经注册。
4. 生成 6 位随机验证码。
5. 对验证码进行哈希。
6. 保存用户和验证码信息。
7. 发送邮件。
8. 返回验证码有效期。

### 验证邮箱

```http
POST /api/auth/verify-email
Content-Type: application/json
```

请求：

```json
{
  "email": "user@example.com",
  "code": "123456"
}
```

成功响应：

```json
{
  "ok": true,
  "message": "邮箱验证成功"
}
```

验证失败时统一返回类似：

```json
{
  "ok": false,
  "message": "验证码错误或已过期"
}
```

不要返回“验证码错误”“验证码不存在”“验证码已过期”等过于详细的信息，避免泄露内部状态。

### 重新发送验证码

```http
POST /api/auth/resend-code
Content-Type: application/json
```

请求：

```json
{
  "email": "user@example.com"
}
```

限制建议：

- 同一邮箱 60 秒内最多发送一次。
- 同一邮箱每天限制发送次数。
- 同一 IP 限制注册和发送次数。
- 重新发送后旧验证码立即失效。

### 登录限制

登录接口在签发 session 或 JWT 前检查：

```ts
if (!user.emailVerified) {
  return error('请先完成邮箱验证')
}
```

## 5. Node.js 实现参考

安装依赖：

```bash
npm install nodemailer bcrypt
```

SMTP 客户端：

```ts
import nodemailer from 'nodemailer'

export const mailer = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT ?? 465),
  secure: process.env.MAIL_SECURE !== 'false',
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASSWORD,
  },
})
```

发送邮件：

```ts
export async function sendEmailCode(
  email: string,
  code: string,
) {
  await mailer.sendMail({
    from: `"酒搭子" <${process.env.MAIL_FROM}>`,
    to: email,
    subject: '酒搭子注册验证码',
    text: `你的注册验证码是 ${code}，10分钟内有效。`,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.7">
        <h2 style="color:#d97706">酒搭子注册验证</h2>
        <p>你的注册验证码是：</p>
        <p style="font-size:32px;font-weight:700;letter-spacing:8px;color:#c2410c">
          ${code}
        </p>
        <p>验证码 10 分钟内有效，请勿转发给他人。</p>
      </div>
    `,
  })
}
```

验证码生成：

```ts
import crypto from 'node:crypto'

export function createEmailCode() {
  return crypto.randomInt(100000, 1000000).toString()
}
```

验证码哈希建议使用项目已有的密码哈希工具，例如 bcrypt：

```ts
const codeHash = await bcrypt.hash(code, 10)
```

校验时使用：

```ts
const valid = await bcrypt.compare(code, user.emailVerifyCodeHash)
```

## 6. Flask 实现参考

安装依赖：

```bash
pip install Flask-Mail bcrypt
```

配置：

```python
app.config.update(
    MAIL_SERVER="smtp.qq.com",
    MAIL_PORT=465,
    MAIL_USE_SSL=True,
    MAIL_USERNAME=os.environ["MAIL_USER"],
    MAIL_PASSWORD=os.environ["MAIL_PASSWORD"],
    MAIL_DEFAULT_SENDER=os.environ["MAIL_FROM"],
)
```

发送邮件：

```python
from flask_mail import Mail, Message

mail = Mail(app)

def send_email_code(email: str, code: str):
    msg = Message(
        subject="酒搭子注册验证码",
        recipients=[email],
        body=f"你的注册验证码是：{code}，10分钟内有效。",
        html=f"""
        <div style="font-family:Arial,sans-serif;line-height:1.7">
          <h2 style="color:#d97706">酒搭子注册验证</h2>
          <p>你的注册验证码是：</p>
          <p style="font-size:32px;font-weight:700;letter-spacing:8px;color:#c2410c">
            {code}
          </p>
          <p>验证码 10 分钟内有效，请勿转发给他人。</p>
        </div>
        """,
    )
    mail.send(msg)
```

## 7. 前端页面流程

### 注册页

注册页显示：

- 邮箱输入框
- 密码输入框
- 确认密码输入框
- 注册按钮

注册接口返回成功后跳转到验证页。

### 验证页

验证页显示：

- 当前邮箱，例如 `u***@qq.com`
- 6 位验证码输入框
- “验证邮箱”按钮
- “重新发送”按钮
- 60 秒倒计时
- 修改邮箱入口

状态提示：

- 发送成功：`验证码已发送，请检查邮箱`
- 验证成功：跳转首页或登录页
- 验证失败：`验证码错误或已过期`
- 重发太频繁：`请稍后再试`

不要把验证码输出到浏览器控制台，也不要把 SMTP 授权码放进前端代码。

## 8. 安全要求

必须做到：

- SMTP 授权码只存在服务端环境变量。
- `.env` 加入 `.gitignore`。
- 验证码只保存哈希。
- 验证码 10 分钟后失效。
- 验证成功后立即清除验证码字段。
- 错误次数达到 5 次后使当前验证码失效。
- 发送接口增加邮箱和 IP 限流。
- 邮箱字段做统一小写和空格清理。
- 生产环境必须使用 HTTPS。

## 9. 失败处理

邮件发送失败时：

1. 不要把用户标记为已验证。
2. 记录服务端错误日志。
3. 返回用户可理解的提示：`邮件暂时发送失败，请稍后重试`。
4. 不返回 SMTP 服务器、授权码或堆栈信息。
5. 发送失败的验证码应立即失效。

## 10. 实现顺序

建议队友按照以下顺序执行：

1. 确认后端框架和用户表结构。
2. 在 QQ 邮箱开启 SMTP 并生成授权码。
3. 增加环境变量配置。
4. 增加用户表字段和迁移脚本。
5. 实现邮件发送服务。
6. 实现注册接口。
7. 实现验证码验证接口。
8. 实现重新发送接口和限流。
9. 修改登录接口，拦截未验证账号。
10. 开发注册验证页。
11. 配置生产环境变量。
12. 进行邮箱收信、过期、重发、错误次数和重复注册检查。

## 11. 交付检查清单

- [ ] QQ 邮箱 SMTP 已开启。
- [ ] 使用授权码而非 QQ 登录密码。
- [ ] SMTP 配置只在服务端。
- [ ] 注册后可以收到验证码。
- [ ] 正确验证码可以验证成功。
- [ ] 错误验证码不能通过。
- [ ] 过期验证码不能通过。
- [ ] 重新发送后旧验证码失效。
- [ ] 未验证用户不能登录。
- [ ] 已验证用户可以正常登录。
- [ ] 邮箱和 IP 有发送频率限制。
- [ ] 生产环境使用 HTTPS。
- [ ] `.env` 没有提交到 Git。
