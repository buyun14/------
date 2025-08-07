import json
import random
import math
import time

def generate_sample_mouse_data():
    """生成示例鼠标追踪数据用于测试"""
    
    # 生成示例鼠标移动路径（模拟在一个正方形中移动）
    events = []
    start_time = int(time.time() * 1000)  # 当前时间戳（毫秒）
    
    # 生成移动路径 - 模拟在屏幕上画一个正方形
    for i in range(100):
        t = i / 10.0
        x = 200 + 100 * math.cos(t)
        y = 200 + 100 * math.sin(t)
        
        event = {
            "type": "mousemove",
            "x": int(x),
            "y": int(y),
            "clientTime": start_time + i * 50,  # 每50毫秒一个点
            "elapsed": i * 50,
            "target": "DIV#content"
        }
        events.append(event)
        
        # 每10个点添加一个点击事件
        if i % 10 == 0 and i > 0:
            click_event = {
                "type": "click",
                "x": int(x),
                "y": int(y),
                "button": 0 if random.random() > 0.1 else 2,  # 90%左键，10%右键
                "clientTime": start_time + i * 50,
                "elapsed": i * 50,
                "target": "DIV#content"
            }
            events.append(click_event)
    
    # 添加一些滚动事件
    for i in range(0, 500, 100):
        scroll_event = {
            "type": "scroll",
            "scrollX": 0,
            "scrollY": i,
            "clientTime": start_time + 5000 + i * 10,
            "elapsed": 5000 + i * 10
        }
        events.append(scroll_event)
    
    # 创建完整的数据结构
    sample_data = {
        "sessionId": "mt-sample123-" + str(start_time),
        "events": events,
        "metadata": {
            "url": "https://example.com/sample-page",
            "resolution": "1920x1080",
            "viewport": "1920x960",
            "devicePixelRatio": 1,
            "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "startTime": start_time,
            "endTime": start_time + 10000
        }
    }
    
    # 保存到文件
    with open('sample_mouse_data.json', 'w', encoding='utf-8') as f:
        json.dump(sample_data, f, indent=2, ensure_ascii=False)
    
    print("示例数据已生成并保存到 sample_mouse_data.json")
    print(f"数据包含 {len(events)} 个事件")
    return sample_data

if __name__ == "__main__":
    generate_sample_mouse_data()