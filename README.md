# 鼠标路径追踪模块

一个轻量级的鼠标路径追踪工具，可用于用户行为分析、用户体验研究等场景。

## 功能特点

- 实时追踪鼠标移动、点击和滚动事件
- 可配置的采样间隔，避免性能问题
- 数据匿名化处理，保护用户隐私
- 敏感区域排除机制（如密码输入框）
- 支持浏览器插件和嵌入式使用
- 数据导出和分析功能
- 多种数据存储方式
- Python可视化分析工具

## 快速开始

### 嵌入到现有网站

1. 将 `mouseTracker.js` 文件复制到你的项目中
2. 在 HTML 页面中引入该文件：

```html
<script src="mouseTracker.js"></script>
```

3. 初始化并启动追踪器：

```javascript
// 创建追踪器实例
const tracker = new MouseTracker({
  samplingInterval: 100,  // 采样间隔（毫秒）
  maxQueueSize: 1000,     // 最大事件队列长度
  excludeSelectors: ['[type="password"]', '[type="email"]']  // 排除的选择器
});

// 初始化追踪器
tracker.init();

// 在需要时获取数据
const data = tracker.getData();
console.log(data);

// 停止追踪
tracker.stop();
```

### 集成到浏览器插件

1. 将所有文件复制到插件目录
2. 在 `manifest.json` 中声明相关内容脚本：

```json
{
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["mouseTracker.js", "content.js"]
    }
  ]
}
```

3. 插件将自动在所有页面上运行鼠标追踪

## 配置选项

| 选项 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| samplingInterval | number | 100 | 采样间隔（毫秒） |
| maxQueueSize | number | 1000 | 最大事件队列长度 |
| enableAnonymization | boolean | true | 是否启用数据匿名化 |
| excludeSelectors | array | [] | 排除的选择器列表 |
| storageKey | string | 'mouseTrackerData' | 本地存储键名 |
| onEvent | function | null | 事件回调函数 |
| onDataSend | function | null | 数据发送回调函数 |

## 数据存储

### 1. 内存存储
所有追踪数据首先存储在内存中，确保实时访问性能。

### 2. localStorage存储
在浏览器环境中，数据会自动保存到localStorage中，即使页面刷新或关闭也不会丢失：
```javascript
// 数据以JSON格式存储在localStorage中
const storedData = localStorage.getItem('mouseTrackerData');
```

### 3. IndexedDB存储（浏览器插件模式）
在浏览器插件模式下，数据会保存到IndexedDB数据库中，提供更强大的存储能力：
- 使用IndexedDB存储大量数据
- 支持会话管理
- 可以保存多个会话的历史数据

### 4. 服务器端存储
可以通过配置onDataSend回调将数据发送到服务器：
```javascript
const tracker = new MouseTracker({
  onDataSend: function(data) {
    // 发送到服务器
    fetch('/api/mouse-tracking', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
  }
});
```

## 数据导出

### 1. 导出为JSON格式
将完整的鼠标追踪数据导出为JSON格式，包含所有事件和元数据：
```javascript
// 在示例页面或插件中点击"导出为JSON"按钮
// 或在代码中直接调用
const data = tracker.getData();
// 然后将数据转换为JSON并下载
```

### 2. 导出为CSV格式
将鼠标事件数据导出为CSV格式，便于在Excel等电子表格软件中分析：
```javascript
// 在示例页面或插件中点击"导出为CSV"按钮
// 或在代码中直接调用
const events = tracker.getData().events;
// 然后将事件数据转换为CSV并下载
```

### 3. 使用场景
- **数据分析**：导出的数据可以在Excel、Python、R等工具中进行进一步分析
- **数据共享**：可以将数据导出并分享给团队成员或研究人员
- **备份**：导出数据作为备份，防止浏览器数据丢失
- **可视化**：导出的数据可以用于生成热图、路径图等可视化图表

## Python可视化分析工具

项目包含一个Python可视化工具，可以用来分析和可视化导出的鼠标追踪数据。

### 安装依赖

```bash
pip install matplotlib numpy
```

### 生成示例数据

```bash
python generate_sample_data.py
```

这将生成一个名为 `sample_mouse_data.json` 的示例数据文件。

### 运行可视化程序

```bash
# 显示鼠标路径
python visualize_mouse_data.py sample_mouse_data.json

# 显示统计数据
python visualize_mouse_data.py sample_mouse_data.json --stats

# 显示事件时间线
python visualize_mouse_data.py sample_mouse_data.json --timeline

# 动画展示鼠标路径
python visualize_mouse_data.py sample_mouse_data.json --animate

# 组合多个选项
python visualize_mouse_data.py sample_mouse_data.json --stats --timeline
```

### 可视化功能

1. **鼠标路径可视化**：
   - 绘制鼠标移动轨迹
   - 区分显示左键和右键点击事件
   - 匹配屏幕坐标系

2. **事件时间线**：
   - 显示所有事件的时间分布
   - 区分不同类型的事件（移动、点击、滚动）

3. **动画展示**：
   - 动态回放鼠标移动过程
   - 实时显示当前位置

4. **统计数据**：
   - 显示各类事件的数量统计
   - 展示追踪时长等元数据

## 数据格式

追踪器收集的数据格式如下：

```json
{
  "sessionId": "mt-abc123-1234567890",
  "events": [
    {
      "type": "mousemove",
      "x": 100,
      "y": 200,
      "clientTime": 1234567890123,
      "elapsed": 1200,
      "target": "BUTTON#submit"
    },
    {
      "type": "click",
      "x": 100,
      "y": 200,
      "button": 0,
      "clientTime": 1234567890123,
      "elapsed": 1250,
      "target": "BUTTON#submit",
      "path": ["BUTTON", "DIV.form", "BODY"]
    }
  ],
  "metadata": {
    "url": "https://example.com",
    "resolution": "1920x1080",
    "viewport": "1920x960",
    "devicePixelRatio": 1,
    "userAgent": "Mozilla/5.0...",
    "startTime": 1234567890123,
    "endTime": 1234567895123
  }
}
```

## 隐私保护

该工具内置了隐私保护机制：

1. 默认启用数据匿名化
2. 可配置敏感区域排除列表
3. 不收集具体文本内容
4. 不存储用户个人身份信息

## 性能优化

1. 使用节流函数控制采样频率
2. 限制事件队列长度
3. 使用高效的事件监听机制
4. 在页面卸载时使用 `sendBeacon` 发送数据

## 浏览器兼容性

- Chrome 45+
- Firefox 30+
- Safari 11+
- Edge 17+

## 许可证

MIT