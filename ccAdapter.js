const express = require('express');
const axios = require('axios');
const xml2js = require('xml2js');

class GitLabCcTrayAdapter {
    constructor() {
        this.app = express();
        this.port = process.env.PORT || 4399;
        this.setupMiddleware();
        this.setupRoutes();
    }

    setupMiddleware() {
        this.app.use(express.json());
        this.app.use((req, res, next) => {
            res.header('Access-Control-Allow-Origin', '*');
            res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
            next();
        });
    }

    setupRoutes() {
        // 主要的ccTray API端点
        this.app.get('/cc.xml', async (req, res) => {
            try {
                let { gitlab_url, access_token } = req.query;

                gitlab_url = gitlab_url 
                
                if (!gitlab_url || !access_token) {
                    return res.status(400).json({
                        error: 'Missing required parameters: gitlab_url and access_token'
                    });
                }

                const ccTrayXml = await this.generateCcTrayXml(gitlab_url, access_token);
                res.set('Content-Type', 'application/xml');
                res.send(ccTrayXml);
            } catch (error) {
                console.error('Error generating ccTray XML:', error);
                res.status(500).json({ error: 'Internal server error' });
            }
        });

        // 健康检查端点
        this.app.get('/health', (req, res) => {
            res.json({ status: 'ok', timestamp: new Date().toISOString() });
        });
    }

    async generateCcTrayXml(gitlabUrl, accessToken) {
        try {
            // 获取用户有权限的所有项目
            const projects = await this.getUserProjects(gitlabUrl, accessToken);
            // console.log(`accessToken: ${accessToken} Fetch ${projects.length} projects`);

            // 获取每个项目的最新pipeline状态
            const projectStatuses = await Promise.all(
                projects.map(project => this.getProjectPipelineStatus(gitlabUrl, accessToken, project))
            );

            // 过滤掉没有pipeline的项目
            const validStatuses = projectStatuses.filter(status => status !== null);

            // 转换为ccTray格式
            return this.convertToCcTrayXml(validStatuses);
        } catch (error) {
            console.error('Error in generateCcTrayXml:', error);
            throw error;
        }
    }

    async getUserProjects(gitlabUrl, accessToken) {
        try {
            const baseUrl = gitlabUrl.replace(/\/$/, '');
            let allProjects = [];
            let page = 1;
            const perPage = 100;

            while (true) {
                const response = await axios.get(`${baseUrl}/api/v4/projects`, {
                    headers: {
                        'Authorization': `Bearer ${accessToken}`
                    },
                    params: {
                        membership: true,
                        page: page,
                        per_page: perPage,
                        order_by: 'last_activity_at',
                        sort: 'desc'
                    }
                });

                const projects = response.data;
                if (projects.length === 0) break;

                allProjects = allProjects.concat(projects);
                page++;

                // 如果返回的项目数少于每页数量，说明已经是最后一页
                if (projects.length < perPage) break;
            }

            return allProjects;
        } catch (error) {
            console.error('Error fetching user projects:', error);
            throw new Error(`Failed to fetch projects: ${error.message}`);
        }
    }

    async getProjectPipelineStatus(gitlabUrl, accessToken, project) {
        try {
            const baseUrl = gitlabUrl.replace(/\/$/, '');
            
            // 获取项目的最新pipeline
            const response = await axios.get(`${baseUrl}/api/v4/projects/${project.id}/pipelines`, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`
                },
                params: {
                    per_page: 1,
                    order_by: 'updated_at',
                    sort: 'desc'
                }
            });

            const pipelines = response.data;
            if (pipelines.length === 0) {
                return null; // 没有pipeline
            }

            const latestPipeline = pipelines[0];

            return {
                name: project.path_with_namespace,
                activity: this.mapPipelineStatusToActivity(latestPipeline.status),
                lastBuildStatus: this.mapPipelineStatusToBuildStatus(latestPipeline.status),
                lastBuildLabel: latestPipeline.id.toString(),
                lastBuildTime: latestPipeline.updated_at,
                webUrl: latestPipeline.web_url,
                projectUrl: project.web_url
            };
        } catch (error) {
            console.error(`Error fetching pipeline for project ${project.path_with_namespace}:`, error);
            return null;
        }
    }

    mapPipelineStatusToActivity(status) {
        switch (status) {
            case 'running':
            case 'pending':
                return 'Building';
            case 'success':
            case 'failed':
            case 'canceled':
            case 'skipped':
                return 'Sleeping';
            default:
                return 'Sleeping';
        }
    }

    mapPipelineStatusToBuildStatus(status) {
        switch (status) {
            case 'success':
                return 'Success';
            case 'failed':
                return 'Failure';
            case 'running':
            case 'pending':
                return 'Unknown';
            case 'canceled':
                return 'Failure';
            case 'skipped':
                return 'Success';
            default:
                return 'Unknown';
        }
    }

    convertToCcTrayXml(projectStatuses) {
        const builder = new xml2js.Builder({
            rootName: 'Projects',
            xmldec: { version: '1.0', encoding: 'utf-8' }
        });

        const projects = projectStatuses.map(status => ({
            $: {
                name: status.name,
                activity: status.activity,
                lastBuildStatus: status.lastBuildStatus,
                lastBuildLabel: status.lastBuildLabel,
                lastBuildTime: status.lastBuildTime,
                webUrl: status.webUrl
            }
        }));

        const xmlObject = {
            Project: projects
        };

        return builder.buildObject(xmlObject);
    }

    start() {
        this.app.listen(this.port, () => {
            console.log(`GitLab ccTray Adapter running on port ${this.port}`);
            console.log(`ccTray XML endpoint: http://localhost:${this.port}/cc.xml?gitlab_url=YOUR_GITLAB_URL&access_token=YOUR_ACCESS_TOKEN`);
            console.log(`Health check: http://localhost:${this.port}/health`);
        });
    }
}

// 启动服务器
if (require.main === module) {
    const adapter = new GitLabCcTrayAdapter();
    adapter.start();
}

module.exports = GitLabCcTrayAdapter;