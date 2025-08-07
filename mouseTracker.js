/**
 * 鼠标路径追踪模块
 * 可以轻松嵌入到任何网站中，用于追踪和分析用户鼠标行为
 */

class MouseTracker {
  constructor(options = {}) {
    // 默认配置
    this.config = {
      samplingInterval: options.samplingInterval || 100, // 采样间隔（毫秒）
      maxQueueSize: options.maxQueueSize || 1000, // 最大事件队列长度
      enableAnonymization: options.enableAnonymization !== false, // 默认启用匿名化
      excludeSelectors: options.excludeSelectors || [], // 排除的选择器
      storageKey: options.storageKey || 'mouseTrackerData', // 本地存储键名
      onEvent: options.onEvent || null, // 事件回调
      onDataSend: options.onDataSend || null, // 数据发送回调
      ...options
    };

    // 内部状态
    this.events = [];
    this.startTime = Date.now();
    this.isTracking = false;
    this.lastPosition = { x: 0, y: 0 };
    
    // 节流函数
    this.throttledTrack = this.throttle(this.trackMouse.bind(this), this.config.samplingInterval);
    
    // 从本地存储恢复数据（如果存在）
    this.restoreData();
  }

  // 节流函数实现
  throttle(func, delay) {
    let timeoutId;
    let lastExecTime = 0;
    return function (...args) {
      const currentTime = Date.now();
      
      if (currentTime - lastExecTime > delay) {
        func.apply(this, args);
        lastExecTime = currentTime;
      } else {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          func.apply(this, args);
          lastExecTime = Date.now();
        }, delay - (currentTime - lastExecTime));
      }
    };
  }

  // 初始化追踪器
  init() {
    if (this.isTracking) return;
    
    // 绑定事件监听器
    document.addEventListener('mousemove', this.throttledTrack);
    document.addEventListener('click', this.trackClick.bind(this));
    document.addEventListener('scroll', this.trackScroll.bind(this));
    
    this.isTracking = true;
    console.log('MouseTracker initialized');
  }

  // 停止追踪
  stop() {
    if (!this.isTracking) return;
    
    document.removeEventListener('mousemove', this.throttledTrack);
    document.removeEventListener('click', this.trackClick.bind(this));
    document.removeEventListener('scroll', this.trackScroll.bind(this));
    
    this.isTracking = false;
    console.log('MouseTracker stopped');
  }

  // 追踪鼠标移动
  trackMouse(e) {
    const event = {
      type: 'mousemove',
      x: e.clientX,
      y: e.clientY,
      pageX: e.pageX,
      pageY: e.pageY,
      clientTime: Date.now(),
      elapsed: Date.now() - this.startTime,
      target: this.getElementSelector(e.target)
    };

    // 添加到事件队列
    this.addEvent(event);
  }

  // 追踪点击事件
  trackClick(e) {
    const event = {
      type: 'click',
      x: e.clientX,
      y: e.clientY,
      button: e.button, // 0: 左键, 1: 中键, 2: 右键
      clientTime: Date.now(),
      elapsed: Date.now() - this.startTime,
      target: this.getElementSelector(e.target),
      path: this.getElementPath(e.target)
    };

    // 检查是否在排除区域
    if (this.isExcludedElement(e.target)) {
      return;
    }

    // 添加到事件队列
    this.addEvent(event);
  }

  // 追踪滚动事件
  trackScroll(e) {
    const event = {
      type: 'scroll',
      scrollX: window.scrollX,
      scrollY: window.scrollY,
      clientTime: Date.now(),
      elapsed: Date.now() - this.startTime
    };

    // 添加到事件队列
    this.addEvent(event);
  }

  // 添加事件到队列
  addEvent(event) {
    // 如果启用了匿名化处理
    if (this.config.enableAnonymization) {
      this.anonymizeEvent(event);
    }

    // 添加事件到队列
    this.events.push(event);
    
    // 调用事件回调（如果提供）
    if (this.config.onEvent) {
      this.config.onEvent(event);
    }

    // 限制队列大小
    if (this.events.length > this.config.maxQueueSize) {
      this.events.shift();
    }
    
    // 保存数据到本地存储
    this.saveData();
  }

  // 匿名化事件数据
  anonymizeEvent(event) {
    // 移除可能包含敏感信息的数据
    if (event.target) {
      // 移除可能包含敏感信息的属性
      event.target = event.target.replace(/\[data-[\w-]+=["'][^"']*["'\]]/g, '');
    }
    
    // 对于路径数据，只保留标签名
    if (event.path) {
      event.path = event.path.map(el => el.split('.')[0].split('#')[0]);
    }
  }

  // 检查元素是否在排除列表中
  isExcludedElement(element) {
    for (let selector of this.config.excludeSelectors) {
      if (element.matches && element.matches(selector)) {
        return true;
      }
    }
    return false;
  }

  // 获取元素的选择器
  getElementSelector(element) {
    if (!element || !element.tagName) return '';
    
    let selector = element.tagName.toLowerCase();
    
    if (element.id) {
      selector += '#' + element.id;
    }
    
    if (element.className && typeof element.className === 'string') {
      selector += '.' + element.className.trim().replace(/\s+/g, '.');
    }
    
    return selector;
  }

  // 获取元素路径
  getElementPath(element) {
    const path = [];
    while (element && element.parentNode) {
      path.unshift(this.getElementSelector(element));
      element = element.parentNode;
    }
    return path;
  }

  // 获取收集的数据
  getData() {
    const metadata = {
      url: window.location.href,
      resolution: `${window.screen.width}x${window.screen.height}`,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      devicePixelRatio: window.devicePixelRatio,
      userAgent: navigator.userAgent,
      startTime: this.startTime,
      endTime: Date.now()
    };

    return {
      sessionId: this.generateSessionId(),
      events: [...this.events],
      metadata: metadata
    };
  }

  // 生成会话ID
  generateSessionId() {
    return 'mt-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now();
  }

  // 发送数据
  sendData() {
    const data = this.getData();
    
    // 如果提供了数据发送回调，使用它
    if (this.config.onDataSend) {
      this.config.onDataSend(data);
    } else {
      // 默认使用 beacon API 发送数据
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/mouse-tracking-data', JSON.stringify(data));
      } else {
        // 降级到 fetch API
        fetch('/mouse-tracking-data', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(data)
        });
      }
    }
    
    return data;
  }

  // 清空事件队列
  clearData() {
    this.events = [];
    this.startTime = Date.now();
    this.saveData(); // 清空后也保存一下状态
  }

  // 保存数据到本地存储
  saveData() {
    try {
      const dataToSave = {
        events: this.events,
        startTime: this.startTime
      };
      localStorage.setItem(this.config.storageKey, JSON.stringify(dataToSave));
    } catch (e) {
      console.warn('Failed to save mouse tracking data to localStorage:', e);
    }
  }

  // 从本地存储恢复数据
  restoreData() {
    try {
      const savedData = localStorage.getItem(this.config.storageKey);
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        this.events = parsedData.events || [];
        this.startTime = parsedData.startTime || Date.now();
        console.log(`Restored ${this.events.length} events from localStorage`);
      }
    } catch (e) {
      console.warn('Failed to restore mouse tracking data from localStorage:', e);
    }
  }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MouseTracker;
} else {
  window.MouseTracker = MouseTracker;
}