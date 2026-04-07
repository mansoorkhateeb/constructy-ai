"""
Setup script to create project directories.
Run this file first: python setup_dirs.py
"""
import os

base_path = os.path.dirname(os.path.abspath(__file__))

directories = ['models', 'routes', 'services', 'data']

for d in directories:
    path = os.path.join(base_path, d)
    os.makedirs(path, exist_ok=True)
    print(f"Created: {path}")

print("\nAll directories created! Now run: pip install -r requirements.txt")
