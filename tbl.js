class CachedScraper {
    constructor() {
        // Создаем экземпляр axios с базовыми настройками
        this.client = axios.create({
            baseURL: 'https://example.com',
            timeout: 10000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'ru-RU,ru;q=0.8,en-US;q=0.5,en;q=0.3',
            }
        });
        
        // Простой кэш в памяти
        this.cache = new Map();
        this.cacheTTL = 5 * 60 * 1000; // 5 минут в миллисекундах
    }

    // Метод для получения данных с кэшированием
    async getWithCache(url, options = {}) {
        const cacheKey = url;
        const cached = this.cache.get(cacheKey);
        
        // Проверяем, есть ли в кэше и не истек ли срок
        if (cached && Date.now() - cached.timestamp < this.cacheTTL) {
            console.log(`📦 Возвращаем данные из кэша для: ${url}`);
            return cached.data;
        }

        // Если нет в кэше или истекло, делаем запрос
        console.log(`🌐 Выполняем запрос к: ${url}`);
        try {
            const response = await this.client.get(url, options);
            
            // Сохраняем в кэш
            this.cache.set(cacheKey, {
                data: response,
                timestamp: Date.now()
            });
            
            return response;
        } catch (error) {
            console.error(`Ошибка при запросе ${url}:`, error.message);
            throw error;
        }
    }

    // Метод для очистки устаревшего кэша
    clearExpiredCache() {
        const now = Date.now();
        for (const [key, value] of this.cache.entries()) {
            if (now - value.timestamp > this.cacheTTL) {
                this.cache.delete(key);
            }
        }
    }

    // Очистка всего кэша
    clearCache() {
        this.cache.clear();
        console.log('🧹 Кэш очищен');
    }
}

module.exports = CachedScraper;