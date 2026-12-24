@echo off
cd /d "%~dp0"
echo 正在启动Web界面...
start http://127.0.0.1:8501
timeout /t 2 /nobreak >nul
python -m streamlit run generate_sales_data_web.py --server.port=8501 --server.address=127.0.0.1 --server.headless=true --browser.gatherUsageStats=false
