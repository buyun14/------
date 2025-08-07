// 浏览器插件弹出窗口脚本

document.addEventListener('DOMContentLoaded', function() {
    const startBtn = document.getElementById('startBtn');
    const stopBtn = document.getElementById('stopBtn');
    const showDataBtn = document.getElementById('showDataBtn');
    const clearBtn = document.getElementById('clearBtn');
    const dataDisplay = document.getElementById('dataDisplay');
    
    // 新增按钮
    const saveSessionBtn = document.getElementById('saveSessionBtn');
    const showSessionsBtn = document.getElementById('showSessionsBtn');
    const clearAllSessionsBtn = document.getElementById('clearAllSessionsBtn');
    
    // 导出按钮
    const jsonExportBtn = document.getElementById('jsonExportBtn');
    const csvExportBtn = document.getElementById('csvExportBtn');

    startBtn.addEventListener('click', function() {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {type: 'startTracking'}, function(response) {
                if (response && response.status === 'started') {
                    dataDisplay.textContent = '已开始追踪';
                }
            });
        });
    });

    stopBtn.addEventListener('click', function() {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {type: 'stopTracking'}, function(response) {
                if (response && response.status === 'stopped') {
                    dataDisplay.textContent = '已停止追踪';
                }
                });
        });
    });

    showDataBtn.addEventListener('click', function() {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {type: 'getData'}, function(response) {
                if (response && response.data) {
                    dataDisplay.innerHTML = '<pre>' + JSON.stringify(response.data, null, 2) + '</pre>';
                }
            });
        });
    });

    clearBtn.addEventListener('click', function() {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {type: 'clearData'}, function(response) {
                if (response && response.status === 'ok') {
                    dataDisplay.textContent = '数据已清空';
                }
            });
        });
    });
    
    // 保存当前会话
    saveSessionBtn.addEventListener('click', function() {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {type: 'saveSession'}, function(response) {
                if (response && response.id) {
                    dataDisplay.textContent = '会话已保存，ID: ' + response.id;
                } else if (response && response.error) {
                    dataDisplay.textContent = '保存失败: ' + response.error;
                }
            });
        });
    });
    
    // 显示所有会话
    showSessionsBtn.addEventListener('click', function() {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {type: 'getSessions'}, function(response) {
                if (response && response.sessions) {
                    dataDisplay.innerHTML = '<pre>' + JSON.stringify(response.sessions, null, 2) + '</pre>';
                } else if (response && response.error) {
                    dataDisplay.textContent = '获取会话失败: ' + response.error;
                }
            });
        });
    });
    
    // 清空所有会话
    clearAllSessionsBtn.addEventListener('click', function() {
        if (confirm('确定要清空所有会话数据吗？')) {
            chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                chrome.tabs.sendMessage(tabs[0].id, {type: 'clearAllSessions'}, function(response) {
                    if (response && response.status === 'ok') {
                        dataDisplay.textContent = '所有会话数据已清空';
                    } else if (response && response.error) {
                        dataDisplay.textContent = '清空失败: ' + response.error;
                    }
                });
            });
        }
    });
    
    // 导出为JSON
    jsonExportBtn.addEventListener('click', function() {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {type: 'getData'}, function(response) {
                if (response && response.data) {
                    downloadObjectAsJson(response.data, 'mouse-tracking-data.json');
                    dataDisplay.textContent = 'JSON数据已导出';
                } else {
                    dataDisplay.textContent = '导出失败：无法获取数据';
                }
            });
        });
    });
    
    // 导出为CSV
    csvExportBtn.addEventListener('click', function() {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {type: 'getData'}, function(response) {
                if (response && response.data && response.data.events) {
                    downloadEventsAsCsv(response.data.events, 'mouse-tracking-events.csv');
                    dataDisplay.textContent = 'CSV数据已导出';
                } else {
                    dataDisplay.textContent = '导出失败：无法获取事件数据';
                }
            });
        });
    });
    
    // 下载JSON文件
    function downloadObjectAsJson(obj, filename) {
        const jsonStr = JSON.stringify(obj, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || 'data.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    
    // 下载CSV文件
    function downloadEventsAsCsv(events, filename) {
        if (!events || events.length === 0) {
            alert('没有事件数据可以导出');
            return;
        }
        
        // CSV表头
        const headers = ['type', 'x', 'y', 'clientTime', 'elapsed', 'target'];
        
        // 创建CSV内容
        let csvContent = headers.join(',') + '\n';
        
        // 添加事件数据
        events.forEach(event => {
            const row = headers.map(header => {
                let value = event[header];
                if (typeof value === 'object') {
                    value = JSON.stringify(value);
                }
                // 转义CSV中的特殊字符
                if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
                    value = '"' + value.replace(/"/g, '""') + '"';
                }
                return value;
            });
            csvContent += row.join(',') + '\n';
        });
        
        // 创建并下载文件
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || 'data.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
});