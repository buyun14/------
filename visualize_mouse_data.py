import json
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.animation import FuncAnimation
import argparse
import os

class MouseDataVisualizer:
    def __init__(self, data_file=None):
        self.data_file = data_file
        self.data = None
        self.fig, self.ax = plt.subplots(figsize=(12, 8))
        
        if data_file:
            self.load_data(data_file)
    
    def load_data(self, file_path):
        """加载JSON格式的鼠标追踪数据"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                self.data = json.load(f)
            print(f"成功加载数据文件: {file_path}")
            print(f"数据包含 {len(self.data.get('events', []))} 个事件")
        except Exception as e:
            print(f"加载数据文件时出错: {e}")
            return False
        return True
    
    def plot_mouse_path(self):
        """绘制鼠标路径"""
        if not self.data:
            print("没有数据可绘制")
            return
        
        events = self.data.get('events', [])
        if not events:
            print("数据中没有事件")
            return
        
        # 提取鼠标移动和点击事件的坐标
        x_coords = []
        y_coords = []
        click_events = []
        
        for event in events:
            if event.get('type') in ['mousemove', 'click']:
                x_coords.append(event.get('x', 0))
                y_coords.append(event.get('y', 0))
                
                if event.get('type') == 'click':
                    click_events.append((event.get('x', 0), event.get('y', 0), event.get('button', 0)))
        
        if not x_coords:
            print("没有鼠标坐标数据可绘制")
            return
        
        # 反转y坐标以匹配屏幕坐标系
        screen_height = self.data.get('metadata', {}).get('viewport', '1920x1080').split('x')
        try:
            screen_height = int(screen_height[1]) if len(screen_height) > 1 else 1080
        except:
            screen_height = 1080
            
        y_coords = [screen_height - y for y in y_coords]
        click_events = [(x, screen_height - y, button) for x, y, button in click_events]
        
        # 绘制鼠标路径
        self.ax.clear()
        self.ax.plot(x_coords, y_coords, 'b-', linewidth=1, alpha=0.7, label='Mouse Path')
        self.ax.plot(x_coords, y_coords, 'b.', markersize=2, alpha=0.5)
        
        # 绘制点击事件
        if click_events:
            left_clicks = [(x, y) for x, y, button in click_events if button == 0]
            right_clicks = [(x, y) for x, y, button in click_events if button == 2]
            
            if left_clicks:
                left_x, left_y = zip(*left_clicks)
                self.ax.plot(left_x, left_y, 'go', markersize=8, label='Left Clicks')
            
            if right_clicks:
                right_x, right_y = zip(*right_clicks)
                self.ax.plot(right_x, right_y, 'ro', markersize=8, label='Right Clicks')
        
        # 设置图表属性
        self.ax.set_title('Mouse Tracking Path Visualization')
        self.ax.set_xlabel('X Coordinate')
        self.ax.set_ylabel('Y Coordinate')
        self.ax.legend()
        self.ax.grid(True, alpha=0.3)
        
        # 设置坐标轴范围
        self.ax.set_xlim(0, max(x_coords) * 1.1)
        self.ax.set_ylim(0, screen_height)
        
        plt.tight_layout()
        plt.show()
    
    def animate_mouse_path(self, interval=50):
        """动画展示鼠标路径"""
        if not self.data:
            print("没有数据可绘制")
            return
        
        events = self.data.get('events', [])
        if not events:
            print("数据中没有事件")
            return
        
        # 提取鼠标移动和点击事件的坐标
        x_coords = []
        y_coords = []
        
        for event in events:
            if event.get('type') in ['mousemove', 'click']:
                x_coords.append(event.get('x', 0))
                y_coords.append(event.get('y', 0))
        
        if not x_coords:
            print("没有鼠标坐标数据可绘制")
            return
        
        # 反转y坐标以匹配屏幕坐标系
        screen_height = self.data.get('metadata', {}).get('viewport', '1920x1080').split('x')
        try:
            screen_height = int(screen_height[1]) if len(screen_height) > 1 else 1080
        except:
            screen_height = 1080
            
        y_coords = [screen_height - y for y in y_coords]
        
        # 创建动画
        fig, ax = plt.subplots(figsize=(12, 8))
        
        def animate(i):
            ax.clear()
            if i > 0:
                ax.plot(x_coords[:i], y_coords[:i], 'b-', linewidth=1)
                ax.plot(x_coords[:i], y_coords[:i], 'b.', markersize=2)
                ax.plot(x_coords[i-1], y_coords[i-1], 'ro', markersize=8)
            
            ax.set_title(f'Mouse Tracking Animation ({i}/{len(x_coords)} events)')
            ax.set_xlabel('X Coordinate')
            ax.set_ylabel('Y Coordinate')
            ax.grid(True, alpha=0.3)
            
            # 设置坐标轴范围
            if x_coords and y_coords:
                ax.set_xlim(0, max(x_coords) * 1.1)
                ax.set_ylim(0, screen_height)
        
        anim = FuncAnimation(fig, animate, frames=len(x_coords), interval=interval, repeat=True)
        plt.tight_layout()
        plt.show()
        return anim
    
    def plot_events_timeline(self):
        """绘制事件时间线"""
        if not self.data:
            print("没有数据可绘制")
            return
        
        events = self.data.get('events', [])
        if not events:
            print("数据中没有事件")
            return
        
        # 提取事件时间和类型
        event_times = []
        event_types = []
        
        start_time = events[0].get('clientTime', 0) if events else 0
        
        for event in events:
            event_times.append((event.get('clientTime', 0) - start_time) / 1000)  # 转换为秒
            event_types.append(event.get('type', 'unknown'))
        
        # 创建事件类型映射
        type_mapping = {'mousemove': 0, 'click': 1, 'scroll': 2}
        colors = ['blue', 'red', 'green']
        mapped_types = [type_mapping.get(t, 3) for t in event_types]
        
        # 绘制时间线
        fig, ax = plt.subplots(figsize=(12, 6))
        scatter = ax.scatter(event_times, mapped_types, c=[colors[t] if t < len(colors) else 'gray' for t in mapped_types], alpha=0.6)
        
        # 设置y轴标签
        ax.set_yticks(list(type_mapping.values()))
        ax.set_yticklabels(list(type_mapping.keys()))
        ax.set_title('Mouse Events Timeline')
        ax.set_xlabel('Time (seconds)')
        ax.grid(True, alpha=0.3)
        
        plt.tight_layout()
        plt.show()
    
    def show_statistics(self):
        """显示数据统计信息"""
        if not self.data:
            print("没有数据可分析")
            return
        
        events = self.data.get('events', [])
        if not events:
            print("数据中没有事件")
            return
        
        # 统计各类事件数量
        event_counts = {}
        for event in events:
            event_type = event.get('type', 'unknown')
            event_counts[event_type] = event_counts.get(event_type, 0) + 1
        
        # 计算总时间
        start_time = events[0].get('clientTime', 0)
        end_time = events[-1].get('clientTime', 0)
        total_time = (end_time - start_time) / 1000  # 转换为秒
        
        # 显示统计信息
        print("\n=== 鼠标追踪数据统计 ===")
        print(f"总事件数: {len(events)}")
        print(f"追踪时长: {total_time:.2f} 秒")
        print("\n事件类型统计:")
        for event_type, count in event_counts.items():
            print(f"  {event_type}: {count}")
        
        # 鼠标移动统计
        move_events = [e for e in events if e.get('type') == 'mousemove']
        if move_events:
            print(f"\n鼠标移动事件: {len(move_events)}")
            
        # 点击事件统计
        click_events = [e for e in events if e.get('type') == 'click']
        if click_events:
            print(f"点击事件: {len(click_events)}")
            left_clicks = [e for e in click_events if e.get('button', 0) == 0]
            right_clicks = [e for e in click_events if e.get('button', 0) == 2]
            print(f"  左键点击: {len(left_clicks)}")
            print(f"  右键点击: {len(right_clicks)}")
        
        # 滚动事件统计
        scroll_events = [e for e in events if e.get('type') == 'scroll']
        if scroll_events:
            print(f"滚动事件: {len(scroll_events)}")
        
        metadata = self.data.get('metadata', {})
        print(f"\n元数据:")
        print(f"  URL: {metadata.get('url', 'N/A')}")
        print(f"  分辨率: {metadata.get('resolution', 'N/A')}")
        print(f"  视口大小: {metadata.get('viewport', 'N/A')}")

def main():
    parser = argparse.ArgumentParser(description='可视化鼠标追踪数据')
    parser.add_argument('file', nargs='?', help='JSON数据文件路径')
    parser.add_argument('--animate', action='store_true', help='动画展示鼠标路径')
    parser.add_argument('--timeline', action='store_true', help='显示事件时间线')
    parser.add_argument('--stats', action='store_true', help='显示统计数据')
    
    args = parser.parse_args()
    
    # 如果没有提供文件，尝试使用默认文件
    data_file = args.file
    if not data_file:
        # 查找可能的数据文件
        possible_files = ['mouse-tracking-data.json', 'data.json']
        for filename in possible_files:
            if os.path.exists(filename):
                data_file = filename
                break
    
    if not data_file:
        print("请提供数据文件路径")
        return
    
    # 创建可视化器
    visualizer = MouseDataVisualizer(data_file)
    
    # 根据参数执行相应操作
    if args.stats:
        visualizer.show_statistics()
    
    if args.timeline:
        visualizer.plot_events_timeline()
    
    if args.animate:
        visualizer.animate_mouse_path()
    else:
        # 默认显示鼠标路径
        visualizer.plot_mouse_path()

if __name__ == "__main__":
    main()