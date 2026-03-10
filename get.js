// https://izgr.ru/?mod=boards&page=list&id=150&str=1

const axios = require('axios');
const cheerio = require('cheerio');
const iconv = require('iconv-lite');
const { setupCache } = require('axios-cache-interceptor');
const FileSystemCachedScraper = require('./file-system-cached-scraper');
const { response } = require('express');

const client = axios.create({
    transformResponse: [data => {
        const stringData = iconv.decode(data, 'cp1251');
        try {
            return JSON.parse(stringData);
        } catch (e) {
            return stringData;
        }
    }],
    responseType: 'arraybuffer',
    headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    },
    timeout: 10000,
    baseURL: 'https://izgr.ru'
});

const izgr = new FileSystemCachedScraper( client );


const parseTableList = tbl => {
    const result = [];    
    tbl.find("tr").each((i, row) => {

        console.log( tbl(row).find("td") );

        // const $ = cheerio.load(row);

        // console.log( .html() );

        result.push({
            
        });
    });
    return result;

}

izgr.fetchWithCache('/?mod=boards&page=list&id=150&str=1')
    .then( response => cheerio.load(response.data))
    .then( $ => parseTableList( $(".tablegrey") ));    