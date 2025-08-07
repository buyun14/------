// 浏览器插件的内容脚本
// 当页面加载时自动初始化鼠标追踪器

// IndexedDB数据库操作类
class MouseTrackerDB {
  constructor() {
    this.dbName = 'MouseTrackerDB';
    this.version = 1;
    this.db = null;
  }

  // 打开数据库连接
  async open() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };
      
      // 创建对象存储空间
      request.onupgradeneeded = (event) => {
        this.db = event.target.result;
        
        // 创建sessions存储空间
        if (!this.db.objectStoreNames.contains('sessions')) {
          const store = this.db.createObjectStore('sessions', { keyPath: 'id', autoIncrement: true });
          store.createIndex('startTime', 'startTime', { unique: false });
        }
      };
    });
  }

  // 保存会话数据
  async saveSession(sessionData) {
    if (!this.db) await this.open();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['sessions'], 'readwrite');
      const store = transaction.objectStore('sessions');
      
      const session = {
        startTime: sessionData.metadata.startTime,
        endTime: sessionData.metadata.endTime,
        url: sessionData.metadata.url,
        data: sessionData
      };
      
      const request = store.add(session);
      
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // 获取所有会话数据
  async getAllSessions() {
    if (!this.db) await this.open();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['sessions'], 'readonly');
      const store = transaction.objectStore('sessions');
      
      const request = store.getAll();
      
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // 删除会话数据
  async deleteSession(id) {
    if (!this.db) await this.open();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['sessions'], 'readwrite');
      const store = transaction.objectStore('sessions');
      
      const request = store.delete(id);
      
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // 清空所有数据
  async clearAll() {
    if (!this.db) await this.open();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['sessions'], 'readwrite');
      const store = transaction.objectStore('sessions');
      
      const request = store.clear();
      
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}

// 初始化数据库
const db = new MouseTrackerDB();

(function() {
    // 确保DOM加载完成
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTracker);
    } else {
        initTracker();
    }

    function initTracker() {
        // 创建鼠标追踪器实例
        const tracker = new MouseTracker({
            samplingInterval: 100,
            maxQueueSize: 1000,
            excludeSelectors: ['[type="password"]', '[type="email"]'],
            storageKey: 'mouseTrackerData_' + window.location.hostname,
            onEvent: function(event) {
                // 可以在这里处理实时事件
                // 例如发送到插件的后台脚本
                try {
                    chrome.runtime.sendMessage({
                        type: 'mouseEvent',
                        data: event
                    });
                } catch (e) {
                    // 在非插件环境中忽略错误
                }
            }
        });

        // 初始化追踪器
        tracker.init();

        // 监听来自popup的消息
        try {
            chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
                switch(request.type) {
                    case 'getData':
                        sendResponse({data: tracker.getData()});
                        return true; // 保持消息通道开放以支持异步响应
                    case 'clearData':
                        tracker.clearData();
                        sendResponse({status: 'ok'});
                        return true;
                    case 'startTracking':
                        tracker.init();
                        sendResponse({status: 'started'});
                        return true;
                    case 'stopTracking':
                        tracker.stop();
                        sendResponse({status: 'stopped'});
                        return true;
                    case 'getSessions':
                        db.getAllSessions().then(sessions => {
                            sendResponse({sessions: sessions});
                        }).catch(error => {
                            sendResponse({error: error.message});
                        });
                        return true;
                    case 'saveSession':
                        const data = tracker.getData();
                        db.saveSession(data).then(id => {
                            tracker.clearData(); // 保存后清空当前数据
                            sendResponse({id: id});
                        }).catch(error => {
                            sendResponse({error: error.message});
                        });
                        return true;
                    case 'deleteSession':
                        db.deleteSession(request.id).then(() => {
                            sendResponse({status: 'ok'});
                        }).catch(error => {
                            sendResponse({error: error.message});
                        });
                        return true;
                    case 'clearAllSessions':
                        db.clearAll().then(() => {
                            sendResponse({status: 'ok'});
                        }).catch(error => {
                            sendResponse({error: error.message});
                        });
                        return true;
                }
            });
        } catch (e) {
            // 在非插件环境中忽略错误
        }

        // 页面卸载时发送数据
        window.addEventListener('beforeunload', function() {
            const data = tracker.getData();
            try {
                chrome.runtime.sendMessage({
                    type: 'saveData',
                    data: data
                });
            } catch (e) {
                // 在非插件环境中保存到localStorage
                try {
                    localStorage.setItem('mouseTracker_finalData_' + Date.now(), JSON.stringify(data));
                } catch (e2) {
                    // 忽略存储错误
                }
            }
        });
    }
})();