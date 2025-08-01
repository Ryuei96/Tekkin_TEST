#!/usr/bin/env python3
"""
PDF分析APIサーバーのテストクライアント
"""

import requests
import json
import time
from typing import Dict, Any

class PDFAnalysisClient:
    """PDF分析APIクライアント"""
    
    def __init__(self, base_url: str = "http://localhost:8000"):
        self.base_url = base_url
    
    def get_api_info(self) -> Dict[str, Any]:
        """API情報を取得"""
        response = requests.get(f"{self.base_url}/")
        response.raise_for_status()
        return response.json()
    
    def health_check(self) -> Dict[str, Any]:
        """ヘルスチェック"""
        response = requests.get(f"{self.base_url}/health")
        response.raise_for_status()
        return response.json()
    
    def analyze_all_parts(self) -> Dict[str, Any]:
        """全部品分析（P1-P12）"""
        response = requests.post(f"{self.base_url}/analyze")
        response.raise_for_status()
        return response.json()
    
    def analyze_specific_parts(self, part_numbers: list) -> Dict[str, Any]:
        """指定部品分析"""
        data = {"part_numbers": part_numbers}
        response = requests.post(
            f"{self.base_url}/analyze/parts",
            json=data,
            headers={"Content-Type": "application/json"}
        )
        response.raise_for_status()
        return response.json()
    
    def analyze_single_part(self, part_number: str) -> Dict[str, Any]:
        """単一部品分析"""
        response = requests.get(f"{self.base_url}/analyze/{part_number}")
        response.raise_for_status()
        return response.json()

def main():
    """テストクライアントのメイン関数"""
    client = PDFAnalysisClient()
    
    print("=== PDF分析APIサーバーのテスト ===\n")
    
    try:
        # 1. API情報の取得
        print("1. API情報の取得")
        api_info = client.get_api_info()
        print(f"API情報: {api_info['message']}")
        print(f"バージョン: {api_info['version']}\n")
        
        # 2. ヘルスチェック
        print("2. ヘルスチェック")
        health = client.health_check()
        print(f"ステータス: {health['status']}")
        print(f"タイムスタンプ: {health['timestamp']}\n")
        
        # 3. 単一部品分析のテスト
        print("3. 単一部品分析のテスト (P1)")
        single_result = client.analyze_single_part("P1")
        print(f"ステータス: {single_result['status']}")
        print(f"部品番号: {single_result['part_number']}")
        if single_result['status'] == 'success':
            print(f"分析結果: {single_result['analysis_text'][:100]}...")
        else:
            print(f"エラー: {single_result.get('error', 'Unknown error')}")
        print()
        
        # 4. 指定部品分析のテスト
        print("4. 指定部品分析のテスト (P1, P2, P3)")
        specific_result = client.analyze_specific_parts(["P1", "P2", "P3"])
        print(f"ステータス: {specific_result['status']}")
        print(f"メッセージ: {specific_result['message']}")
        print(f"分析した部品数: {len(specific_result['results'])}")
        print()
        
        # 5. 全部品分析のテスト（時間がかかるので確認）
        user_input = input("全部品分析（P1-P12）を実行しますか？ (y/N): ")
        if user_input.lower() == 'y':
            print("5. 全部品分析のテスト (P1-P12)")
            print("分析を開始します。時間がかかる場合があります...")
            start_time = time.time()
            
            all_result = client.analyze_all_parts()
            
            end_time = time.time()
            print(f"ステータス: {all_result['status']}")
            print(f"メッセージ: {all_result['message']}")
            print(f"分析した部品数: {len(all_result['results'])}")
            print(f"実行時間: {end_time - start_time:.2f}秒")
            print(f"ログファイル: {all_result.get('log_file', 'N/A')}")
            print(f"結果ファイル: {all_result.get('result_file', 'N/A')}")
        
        print("\n=== テスト完了 ===")
        
    except requests.exceptions.ConnectionError:
        print("エラー: APIサーバーに接続できません。")
        print("サーバーが起動していることを確認してください: python main.py")
    except requests.exceptions.HTTPError as e:
        print(f"HTTPエラー: {e}")
        print(f"レスポンス: {e.response.text}")
    except Exception as e:
        print(f"予期しないエラー: {e}")

if __name__ == "__main__":
    main()