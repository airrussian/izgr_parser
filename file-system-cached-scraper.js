const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");

class FileSystemCachedScraper {
    constructor(client, cacheDir = './cache') {
        this.client = client;        
        this.cacheDir = cacheDir;
        this.cacheTTL = 3600000; // 1 час в миллисекундах
        this.initCache();
    }

    async initCache() {
        try {
            await fs.mkdir(this.cacheDir, { recursive: true });
            console.log(`📁 Директория кэша создана: ${this.cacheDir}`);
        } catch (error) {
            console.error('Ошибка при создании директории кэша:', error);
        }
    }

    // Генерация имени файла из URL
    getCacheFileName(url) {
        const hash = crypto.createHash('md5').update(url).digest('hex');
        return path.join(this.cacheDir, `${hash}.json`);
    }

    async getFromCache(url) {
        const cacheFile = this.getCacheFileName(url);
        
        try {
            const stats = await fs.stat(cacheFile);
            
            // Проверяем TTL
            if (Date.now() - stats.mtimeMs > this.cacheTTL) {
                console.log(`⌛ Кэш устарел для: ${url}`);
                return null;
            }
            
            const data = await fs.readFile(cacheFile, 'utf-8');
            console.log(`📦 Загружено из кэша: ${url}`);
            return JSON.parse(data);
            
        } catch (error) {
            // Файл не существует или ошибка чтения
            return null;
        }
    }

    async saveToCache(url, data) {
        const cacheFile = this.getCacheFileName(url);
        
        try {
            await fs.writeFile(cacheFile, JSON.stringify({
                data,
                timestamp: Date.now(),
                url
            }), 'utf-8');
            console.log(`💾 Сохранено в кэш: ${url}`);
        } catch (error) {
            console.error('Ошибка при сохранении в кэш:', error);
        }
    }

    async fetchWithCache(url) {
        // Проверяем кэш
        const cached = await this.getFromCache(url);
        if (cached) {
            return cached.data;
        }

        // Загружаем с сервера
        console.log(`🌐 Загружаем: ${url}`);
        try {
            const response = await this.client.get(url);
            
            // Сохраняем в кэш
            await this.saveToCache(url, {
                data: response.data,
                headers: response.headers,
                status: response.status
            });
            
            return response.data;
            
        } catch (error) {
            console.error('Ошибка при загрузке:', error);
            throw error;
        }
    }

    async parseAndExtract(url) {
        const html = await this.fetchWithCache(url);
        const $ = cheerio.load(html);
        
        return {
            title: $('title').text(),
            h1: $('h1').map((i, el) => $(el).text()).get(),
            links: $('a[href]').map((i, el) => ({
                text: $(el).text().trim(),
                href: $(el).attr('href')
            })).get().slice(0, 10)
        };
    }

    // Очистка старого кэша
    async cleanOldCache() {
        try {
            const files = await fs.readdir(this.cacheDir);
            let deleted = 0;
            
            for (const file of files) {
                const filePath = path.join(this.cacheDir, file);
                const stats = await fs.stat(filePath);
                
                if (Date.now() - stats.mtimeMs > this.cacheTTL) {
                    await fs.unlink(filePath);
                    deleted++;
                }
            }
            
            console.log(`🧹 Очищено ${deleted} устаревших файлов кэша`);
            
        } catch (error) {
            console.error('Ошибка при очистке кэша:', error);
        }
    }

    // Получение статистики кэша
    async getCacheStats() {
        try {
            const files = await fs.readdir(this.cacheDir);
            const stats = await Promise.all(
                files.map(async file => {
                    const filePath = path.join(this.cacheDir, file);
                    const stat = await fs.stat(filePath);
                    return {
                        file,
                        size: stat.size,
                        modified: stat.mtime
                    };
                })
            );
            
            return {
                totalFiles: files.length,
                totalSize: stats.reduce((acc, s) => acc + s.size, 0),
                files: stats
            };
            
        } catch (error) {
            console.error('Ошибка при получении статистики:', error);
            return null;
        }
    }
}

module.exports = FileSystemCachedScraper;