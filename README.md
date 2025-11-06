# GitLab ccTray Adapter

这是一个将GitLab项目的pipeline状态转换为ccTray格式的API适配器，可以用于ccMenu等CI/CD监控工具。

## 功能特性

- 通过GitLab access token获取用户有权限的所有项目
- 获取每个项目的最新pipeline状态
- 将pipeline状态转换为标准的ccTray XML格式
- 支持ccMenu等ccTray兼容的监控工具

## 安装和运行

1. 安装依赖：
```bash
npm install
```

2. 启动服务：
```bash
npm start
```

或者使用开发模式（自动重启）：
```bash
npm run dev
```

服务默认运行在端口4399上。

## API使用

### ccTray XML端点

```
GET /cc.xml?gitlab_url=YOUR_GITLAB_URL&access_token=YOUR_ACCESS_TOKEN
```

参数说明：
- `gitlab_url`: GitLab实例的URL（例如：https://gitlab.com 或 https://your-gitlab.example.com）
- `access_token`: GitLab个人访问令牌

### 健康检查端点

```
GET /health
```

返回服务状态信息。

## GitLab Access Token

1. 登录到你的GitLab实例
2. 进入 Settings > Access Tokens
3. 创建一个新的个人访问令牌，至少需要以下权限：
   - `read_api`
   - `read_repository`

## ccMenu配置

在ccMenu中添加新的项目监控：

1. 打开ccMenu
2. 点击 "+" 添加新项目
3. 输入URL：`http://localhost:4399cc.xml?gitlab_url=YOUR_GITLAB_URL&access_token=YOUR_ACCESS_TOKEN`
4. 设置刷新间隔（建议5-10分钟）

## 支持的Pipeline状态映射

| GitLab状态 | ccTray Activity | ccTray BuildStatus |
|-----------|----------------|-------------------|
| running   | Building       | Unknown           |
| pending   | Building       | Unknown           |
| success   | Sleeping       | Success           |
| failed    | Sleeping       | Failure           |
| canceled  | Sleeping       | Failure           |
| skipped   | Sleeping       | Success           |

## 环境变量

- `PORT`: 服务端口（默认：4399）

## 注意事项

- 确保GitLab access token有足够的权限访问项目
- 大量项目可能会导致API响应时间较长
- 建议设置合理的ccMenu刷新间隔，避免频繁请求

## 故障排除

1. 检查GitLab URL是否正确（不要包含尾部斜杠）
2. 确认access token有效且有足够权限
3. 查看控制台日志获取详细错误信息
4. 使用 `/health` 端点检查服务状态