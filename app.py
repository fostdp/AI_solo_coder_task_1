from flask import Flask, jsonify, request, render_template
from flask_cors import CORS
import sqlite3
import random
import json
import os
import uuid
from datetime import datetime
from math import gcd
from functools import reduce

app = Flask(__name__)
CORS(app)

DATABASE = 'math_maze.db'

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS games (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            game_id TEXT UNIQUE NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            maze TEXT NOT NULL,
            current_position TEXT NOT NULL,
            steps INTEGER DEFAULT 0,
            optimal_steps INTEGER DEFAULT 0,
            game_status TEXT DEFAULT 'playing',
            difficulty TEXT DEFAULT 'medium',
            time_seconds INTEGER DEFAULT 0,
            wrong_answers INTEGER DEFAULT 0
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS game_answers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            game_id TEXT NOT NULL,
            question TEXT NOT NULL,
            user_answer TEXT,
            correct_answer TEXT NOT NULL,
            is_correct BOOLEAN DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS game_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            game_id TEXT NOT NULL,
            score INTEGER DEFAULT 0,
            steps INTEGER DEFAULT 0,
            optimal_steps INTEGER DEFAULT 0,
            time_seconds INTEGER DEFAULT 0,
            difficulty TEXT DEFAULT 'medium',
            wrong_answers INTEGER DEFAULT 0,
            completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS achievements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            achievement_id TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            icon TEXT DEFAULT '🏆'
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS player_achievements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            achievement_id TEXT NOT NULL,
            unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(achievement_id)
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            record_type TEXT UNIQUE NOT NULL,
            value INTEGER DEFAULT 0,
            game_id TEXT,
            achieved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    default_achievements = [
        ('perfect_game', '完美通关', '一步不错完成游戏', '⭐'),
        ('speed_demon', '闪电侠', '耗时小于10秒', '⚡'),
        ('five_games', '初露锋芒', '累计完成5局游戏', '🎯'),
        ('ten_games', '勇往直前', '累计完成10局游戏', '🏅'),
        ('twenty_games', '数学大师', '累计完成20局游戏', '👑'),
        ('optimal_path', '寻路达人', '用最优步数完成游戏', '🧭'),
        ('no_hints', '独立思考', '不使用任何提示完成游戏', '🧠'),
        ('hard_mode', '挑战极限', '在困难模式下完成游戏', '💪'),
    ]
    
    for ach_id, name, desc, icon in default_achievements:
        cursor.execute('''
            INSERT OR IGNORE INTO achievements (achievement_id, name, description, icon)
            VALUES (?, ?, ?, ?)
        ''', (ach_id, name, desc, icon))
    
    default_records = [
        ('fastest_time', 999999),
        ('min_steps', 999999),
        ('total_games', 0),
    ]
    
    for rec_type, value in default_records:
        cursor.execute('''
            INSERT OR IGNORE INTO records (record_type, value)
            VALUES (?, ?)
        ''', (rec_type, value))
    
    conn.commit()
    conn.close()

def generate_maze():
    size = 5
    maze = [['.' for _ in range(size)] for _ in range(size)]
    
    walls = [
        (0, 1), (0, 3),
        (1, 1), (1, 3),
        (2, 1), (2, 3),
        (3, 1), (3, 3)
    ]
    
    for r, c in walls:
        maze[r][c] = '#'
    
    maze[0][0] = 'S'
    maze[4][4] = 'E'
    
    return maze

def find_optimal_path(maze):
    size = 5
    start = (0, 0)
    end = (4, 4)
    
    visited = set()
    queue = [(start, [start])]
    
    while queue:
        (pos, path) = queue.pop(0)
        row, col = pos
        
        if pos == end:
            return len(path) - 1
        
        if pos in visited:
            continue
        
        visited.add(pos)
        
        directions = [(0, 1), (0, -1), (1, 0), (-1, 0)]
        for dr, dc in directions:
            new_row, new_col = row + dr, col + dc
            if 0 <= new_row < size and 0 <= new_col < size:
                if maze[new_row][new_col] != '#' and (new_row, new_col) not in visited:
                    queue.append(((new_row, new_col), path + [(new_row, new_col)]))
    
    return -1

def get_all_directions():
    return [(0, 1), (1, 0), (0, -1), (-1, 0)]

def generate_math_question(difficulty='medium'):
    if difficulty == 'easy':
        question_types = ['四则运算', '指数']
    elif difficulty == 'hard':
        question_types = ['四则运算', '分数', '指数', '小数', '括号']
    else:
        question_types = ['四则运算', '分数', '指数']
    
    question_type = random.choice(question_types)
    
    if question_type == '四则运算':
        return generate_arithmetic_question(difficulty)
    elif question_type == '分数':
        return generate_fraction_question(difficulty)
    elif question_type == '指数':
        return generate_exponent_question(difficulty)
    elif question_type == '小数':
        return generate_decimal_question()
    elif question_type == '括号':
        return generate_parenthesis_question()
    else:
        return generate_arithmetic_question(difficulty)

def generate_arithmetic_question(difficulty='medium'):
    if difficulty == 'easy':
        operations = ['+', '-', '×']
        operation = random.choice(operations)
        
        if operation == '+':
            a = random.randint(1, 20)
            b = random.randint(1, 20)
            answer = a + b
            return {
                'question': f'{a} + {b} = ?',
                'correct_answer': str(answer),
                'type': '四则运算',
                'hint': '直接把两个数加起来'
            }
        
        elif operation == '-':
            a = random.randint(10, 50)
            b = random.randint(1, a)
            answer = a - b
            return {
                'question': f'{a} - {b} = ?',
                'correct_answer': str(answer),
                'type': '四则运算',
                'hint': '从第一个数里减去第二个数'
            }
        
        else:
            a = random.randint(1, 10)
            b = random.randint(1, 10)
            answer = a * b
            return {
                'question': f'{a} × {b} = ?',
                'correct_answer': str(answer),
                'type': '四则运算',
                'hint': '用乘法口诀表'
            }
    
    elif difficulty == 'hard':
        operations = ['+', '-', '×', '÷']
        operation = random.choice(operations)
        
        if operation == '+':
            a = random.randint(50, 200)
            b = random.randint(50, 200)
            answer = a + b
            return {
                'question': f'{a} + {b} = ?',
                'correct_answer': str(answer),
                'type': '四则运算',
                'hint': '从个位开始加，注意进位'
            }
        
        elif operation == '-':
            a = random.randint(100, 500)
            b = random.randint(50, a)
            answer = a - b
            return {
                'question': f'{a} - {b} = ?',
                'correct_answer': str(answer),
                'type': '四则运算',
                'hint': '从个位开始减，注意借位'
            }
        
        elif operation == '×':
            a = random.randint(10, 30)
            b = random.randint(2, 12)
            answer = a * b
            return {
                'question': f'{a} × {b} = ?',
                'correct_answer': str(answer),
                'type': '四则运算',
                'hint': '可以拆分成几个小乘法再相加'
            }
        
        else:
            b = random.randint(2, 15)
            answer = random.randint(5, 20)
            a = b * answer
            return {
                'question': f'{a} ÷ {b} = ?',
                'correct_answer': str(answer),
                'type': '四则运算',
                'hint': '想一下乘法口诀，哪个数乘以除数等于被除数'
            }
    
    else:
        operations = ['+', '-', '×', '÷']
        operation = random.choice(operations)
        
        if operation == '+':
            a = random.randint(10, 100)
            b = random.randint(10, 100)
            answer = a + b
            return {
                'question': f'{a} + {b} = ?',
                'correct_answer': str(answer),
                'type': '四则运算',
                'hint': '直接相加两个数'
            }
        
        elif operation == '-':
            a = random.randint(30, 150)
            b = random.randint(10, a)
            answer = a - b
            return {
                'question': f'{a} - {b} = ?',
                'correct_answer': str(answer),
                'type': '四则运算',
                'hint': '从第一个数减去第二个数'
            }
        
        elif operation == '×':
            a = random.randint(2, 12)
            b = random.randint(2, 12)
            answer = a * b
            return {
                'question': f'{a} × {b} = ?',
                'correct_answer': str(answer),
                'type': '四则运算',
                'hint': '用乘法口诀表计算'
            }
        
        else:
            b = random.randint(2, 10)
            answer = random.randint(2, 12)
            a = b * answer
            return {
                'question': f'{a} ÷ {b} = ?',
                'correct_answer': str(answer),
                'type': '四则运算',
                'hint': '除法是乘法的逆运算'
            }

def generate_fraction_question(difficulty='medium'):
    question_subtype = random.choice(['加法', '减法', '乘法'])
    
    if question_subtype in ['加法', '减法']:
        denominator1 = random.randint(2, 6)
        denominator2 = random.randint(2, 6)
        
        common_denominator = denominator1 * denominator2 // gcd(denominator1, denominator2)
        
        numerator1 = random.randint(1, 5)
        numerator2 = random.randint(1, 5)
        
        if question_subtype == '加法':
            result_num = numerator1 * (common_denominator // denominator1) + numerator2 * (common_denominator // denominator2)
            result_den = common_denominator
            question = f'({numerator1}/{denominator1}) + ({numerator2}/{denominator2}) = ?'
            hint = '先通分，分母相同后再把分子相加'
        else:
            if numerator1 * (common_denominator // denominator1) < numerator2 * (common_denominator // denominator2):
                numerator1, numerator2 = numerator2, numerator1
                denominator1, denominator2 = denominator2, denominator1
            result_num = numerator1 * (common_denominator // denominator1) - numerator2 * (common_denominator // denominator2)
            result_den = common_denominator
            question = f'({numerator1}/{denominator1}) - ({numerator2}/{denominator2}) = ?'
            hint = '先通分，分母相同后再把分子相减'
        
        if result_num == 0:
            answer = '0'
        else:
            common_gcd = gcd(abs(result_num), result_den)
            simplified_num = result_num // common_gcd
            simplified_den = result_den // common_gcd
            
            if simplified_den == 1:
                answer = str(simplified_num)
            else:
                answer = f'{simplified_num}/{simplified_den}'
        
        return {
            'question': question,
            'correct_answer': answer,
            'type': '分数',
            'hint': hint
        }
    
    else:
        numerator1 = random.randint(1, 5)
        denominator1 = random.randint(2, 5)
        numerator2 = random.randint(1, 5)
        denominator2 = random.randint(2, 5)
        
        result_num = numerator1 * numerator2
        result_den = denominator1 * denominator2
        
        if result_num == 0:
            answer = '0'
        else:
            common_gcd = gcd(result_num, result_den)
            simplified_num = result_num // common_gcd
            simplified_den = result_den // common_gcd
            
            if simplified_den == 1:
                answer = str(simplified_num)
            else:
                answer = f'{simplified_num}/{simplified_den}'
        
        return {
            'question': f'({numerator1}/{denominator1}) × ({numerator2}/{denominator2}) = ?',
            'correct_answer': answer,
            'type': '分数',
            'hint': '分子乘分子，分母乘分母，然后约分'
        }

def generate_exponent_question(difficulty='medium'):
    question_subtype = random.choice(['幂运算', '平方根'])
    
    if question_subtype == '幂运算':
        if difficulty == 'easy':
            base = random.randint(2, 5)
            exponent = random.randint(2, 3)
        elif difficulty == 'hard':
            base = random.randint(2, 10)
            exponent = random.randint(2, 4)
        else:
            base = random.randint(2, 8)
            exponent = random.randint(2, 3)
        
        answer = base ** exponent
        
        exponent_str = '²' if exponent == 2 else '³' if exponent == 3 else f'^{exponent}'
        return {
            'question': f'{base}{exponent_str} = ?',
            'correct_answer': str(answer),
            'type': '指数',
            'hint': f'{base}的{exponent}次方就是{exponent}个{base}相乘'
        }
    
    else:
        if difficulty == 'easy':
            number = random.randint(2, 7)
        elif difficulty == 'hard':
            number = random.randint(2, 15)
        else:
            number = random.randint(2, 10)
        
        square = number * number
        
        return {
            'question': f'√{square} = ?',
            'correct_answer': str(number),
            'type': '指数',
            'hint': '平方根是哪个数乘以它自己等于这个数'
        }

def generate_decimal_question():
    operations = ['+', '-', '×']
    operation = random.choice(operations)
    
    if operation == '+':
        a = round(random.uniform(1, 10), 1)
        b = round(random.uniform(1, 10), 1)
        answer = round(a + b, 1)
        answer_str = f'{answer:.1f}' if answer != int(answer) else str(int(answer))
        return {
            'question': f'{a:.1f} + {b:.1f} = ?',
            'correct_answer': answer_str,
            'type': '小数',
            'hint': '小数点对齐，像整数加法一样计算'
        }
    
    elif operation == '-':
        a = round(random.uniform(5, 20), 1)
        b = round(random.uniform(1, a), 1)
        answer = round(a - b, 1)
        answer_str = f'{answer:.1f}' if answer != int(answer) else str(int(answer))
        return {
            'question': f'{a:.1f} - {b:.1f} = ?',
            'correct_answer': answer_str,
            'type': '小数',
            'hint': '小数点对齐，像整数减法一样计算'
        }
    
    else:
        a = round(random.uniform(1, 5), 1)
        b = random.randint(2, 10)
        answer = round(a * b, 1)
        answer_str = f'{answer:.1f}' if answer != int(answer) else str(int(answer))
        return {
            'question': f'{a:.1f} × {b} = ?',
            'correct_answer': answer_str,
            'type': '小数',
            'hint': '先忽略小数点，算完后再把小数点放回去'
        }

def generate_parenthesis_question():
    templates = [
        ('({a} + {b}) × {c}', lambda a, b, c: (a + b) * c, '先算括号里的加法，再算乘法'),
        ('{a} × ({b} + {c})', lambda a, b, c: a * (b + c), '先算括号里的加法，再算乘法'),
        ('({a} - {b}) ÷ {c}', lambda a, b, c: (a - b) // c if (a - b) % c == 0 else (a - b) / c, '先算括号里的减法，再算除法'),
        ('{a} + {b} × {c}', lambda a, b, c: a + b * c, '先算乘法，再算加法'),
        ('{a} × {b} - {c}', lambda a, b, c: a * b - c, '先算乘法，再算减法'),
    ]
    
    template, calc_fn, hint = random.choice(templates)
    
    while True:
        a = random.randint(2, 20)
        b = random.randint(2, 10)
        c = random.randint(2, 10)
        
        try:
            answer = calc_fn(a, b, c)
            if isinstance(answer, float) and answer.is_integer():
                answer = int(answer)
            if isinstance(answer, (int, float)) and answer >= 0:
                question = template.format(a=a, b=b, c=c)
                return {
                    'question': f'{question} = ?',
                    'correct_answer': str(answer),
                    'type': '括号运算',
                    'hint': hint
                }
        except:
            continue

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/game/start', methods=['POST'])
def start_game():
    data = request.json or {}
    difficulty = data.get('difficulty', 'medium')
    
    game_id = str(uuid.uuid4())
    
    maze = generate_maze()
    optimal_steps = find_optimal_path(maze)
    
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('''
        INSERT INTO games (game_id, maze, current_position, steps, optimal_steps, game_status, difficulty)
        VALUES (?, ?, ?, 0, ?, 'playing', ?)
    ''', (game_id, json.dumps(maze), json.dumps([0, 0]), optimal_steps, difficulty))
    
    conn.commit()
    conn.close()
    
    return jsonify({
        'game_id': game_id,
        'maze': maze,
        'current_position': [0, 0],
        'optimal_steps': optimal_steps,
        'steps': 0,
        'difficulty': difficulty
    })

@app.route('/api/game/<game_id>/question', methods=['POST'])
def get_question(game_id):
    data = request.json or {}
    target_position = data.get('target_position')
    
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('SELECT * FROM games WHERE game_id = ?', (game_id,))
    game = cursor.fetchone()
    
    if not game:
        conn.close()
        return jsonify({'error': 'Game not found'}), 404
    
    if game['game_status'] != 'playing':
        conn.close()
        return jsonify({'error': 'Game is not active'}), 400
    
    maze = json.loads(game['maze'])
    current_pos = json.loads(game['current_position'])
    
    if target_position:
        row, col = current_pos
        target_row, target_col = target_position
        
        is_adjacent = False
        for dr, dc in get_all_directions():
            if row + dr == target_row and col + dc == target_col:
                is_adjacent = True
                break
        
        if not is_adjacent:
            conn.close()
            return jsonify({'error': 'Target position is not adjacent'}), 400
        
        if maze[target_row][target_col] == '#':
            conn.close()
            return jsonify({'error': 'Target position is a wall'}), 400
    
    question = generate_math_question(game['difficulty'])
    
    conn.close()
    
    return jsonify({
        'question': question,
        'current_position': current_pos,
        'target_position': target_position
    })

@app.route('/api/game/<game_id>/answer', methods=['POST'])
def submit_answer(game_id):
    data = request.json
    user_answer = data.get('answer', '').strip()
    correct_answer = data.get('correct_answer', '').strip()
    question = data.get('question', '')
    target_position = data.get('target_position')
    
    def normalize_answer(ans):
        ans = ans.strip().lower()
        ans = ans.replace(' ', '')
        
        try:
            if '.' in ans:
                num = float(ans)
                if num.is_integer():
                    return str(int(num))
                return f'{num:.1f}'
        except:
            pass
        
        if '/' in ans:
            parts = ans.split('/')
            if len(parts) == 2:
                try:
                    num = int(parts[0])
                    den = int(parts[1])
                    if den != 0:
                        g = gcd(abs(num), abs(den))
                        simplified_num = num // g
                        simplified_den = den // g
                        if simplified_den == 1:
                            return str(simplified_num)
                        return f'{simplified_num}/{simplified_den}'
                except:
                    pass
        
        return ans
    
    normalized_user = normalize_answer(user_answer)
    normalized_correct = normalize_answer(correct_answer)
    
    is_correct = normalized_user == normalized_correct
    
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('SELECT * FROM games WHERE game_id = ?', (game_id,))
    game = cursor.fetchone()
    
    if not game:
        conn.close()
        return jsonify({'error': 'Game not found'}), 404
    
    maze = json.loads(game['maze'])
    current_pos = json.loads(game['current_position'])
    steps = game['steps']
    game_status = game['game_status']
    wrong_answers = game['wrong_answers']
    
    if game_status != 'playing':
        conn.close()
        return jsonify({'error': 'Game is not active'}), 400
    
    cursor.execute('''
        INSERT INTO game_answers (game_id, question, user_answer, correct_answer, is_correct)
        VALUES (?, ?, ?, ?, ?)
    ''', (game_id, question, user_answer, correct_answer, 1 if is_correct else 0))
    
    if is_correct:
        if target_position:
            next_pos = target_position
        else:
            next_pos = get_next_position(maze, current_pos)
        
        if next_pos is None:
            conn.commit()
            conn.close()
            
            return jsonify({
                'correct': True,
                'finished': False,
                'message': '没有可移动的方向',
                'current_position': current_pos,
                'steps': steps
            })
        
        steps += 1
        
        cursor.execute('''
            UPDATE games 
            SET current_position = ?, steps = ?
            WHERE game_id = ?
        ''', (json.dumps(next_pos), steps, game_id))
        conn.commit()
        
        row, col = next_pos
        is_finished = (maze[row][col] == 'E')
        
        conn.close()
        
        return jsonify({
            'correct': True,
            'finished': is_finished,
            'current_position': next_pos,
            'steps': steps,
            'message': '恭喜到达终点！' if is_finished else '回答正确！'
        })
    else:
        wrong_answers += 1
        cursor.execute('''
            UPDATE games 
            SET wrong_answers = ?
            WHERE game_id = ?
        ''', (wrong_answers, game_id))
        conn.commit()
        conn.close()
        
        return jsonify({
            'correct': False,
            'finished': False,
            'current_position': current_pos,
            'steps': steps,
            'message': '回答错误，再试一次！'
        })

def get_next_position(maze, current_pos):
    row, col = current_pos
    size = 5
    
    directions = [
        (0, 1),
        (1, 0),
        (0, -1),
        (-1, 0)
    ]
    
    for dr, dc in directions:
        new_row, new_col = row + dr, col + dc
        if 0 <= new_row < size and 0 <= new_col < size:
            if maze[new_row][new_col] != '#':
                return [new_row, new_col]
    
    return None

@app.route('/api/game/<game_id>/complete', methods=['POST'])
def complete_game(game_id):
    data = request.json
    time_seconds = data.get('time_seconds', 0)
    used_hint = data.get('used_hint', False)
    
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('SELECT * FROM games WHERE game_id = ?', (game_id,))
    game = cursor.fetchone()
    
    if not game:
        conn.close()
        return jsonify({'error': 'Game not found'}), 404
    
    cursor.execute('''
        SELECT COUNT(*) as correct_count FROM game_answers 
        WHERE game_id = ? AND is_correct = 1
    ''', (game_id,))
    correct_count = cursor.fetchone()['correct_count']
    
    cursor.execute('''
        SELECT COUNT(*) as total_count FROM game_answers 
        WHERE game_id = ?
    ''', (game_id,))
    total_count = cursor.fetchone()['total_count']
    
    if total_count > 0:
        score = round((correct_count / total_count) * 100)
    else:
        score = 100
    
    cursor.execute('''
        INSERT INTO game_history (game_id, score, steps, optimal_steps, time_seconds, difficulty, wrong_answers)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (game_id, score, game['steps'], game['optimal_steps'], time_seconds, game['difficulty'], game['wrong_answers']))
    
    cursor.execute('UPDATE records SET value = value + 1 WHERE record_type = ?', ('total_games',))
    
    new_achievements = []
    
    if game['wrong_answers'] == 0:
        cursor.execute('INSERT OR IGNORE INTO player_achievements (achievement_id) VALUES (?)', ('perfect_game',))
        if cursor.rowcount > 0:
            new_achievements.append('perfect_game')
    
    if time_seconds < 10:
        cursor.execute('INSERT OR IGNORE INTO player_achievements (achievement_id) VALUES (?)', ('speed_demon',))
        if cursor.rowcount > 0:
            new_achievements.append('speed_demon')
    
    if game['steps'] == game['optimal_steps']:
        cursor.execute('INSERT OR IGNORE INTO player_achievements (achievement_id) VALUES (?)', ('optimal_path',))
        if cursor.rowcount > 0:
            new_achievements.append('optimal_path')
    
    if not used_hint:
        cursor.execute('INSERT OR IGNORE INTO player_achievements (achievement_id) VALUES (?)', ('no_hints',))
        if cursor.rowcount > 0:
            new_achievements.append('no_hints')
    
    if game['difficulty'] == 'hard':
        cursor.execute('INSERT OR IGNORE INTO player_achievements (achievement_id) VALUES (?)', ('hard_mode',))
        if cursor.rowcount > 0:
            new_achievements.append('hard_mode')
    
    cursor.execute('SELECT value FROM records WHERE record_type = ?', ('total_games',))
    total_games = cursor.fetchone()['value']
    
    achievement_milestones = {
        5: 'five_games',
        10: 'ten_games',
        20: 'twenty_games'
    }
    
    for milestone, ach_id in achievement_milestones.items():
        if total_games >= milestone:
            cursor.execute('INSERT OR IGNORE INTO player_achievements (achievement_id) VALUES (?)', (ach_id,))
            if cursor.rowcount > 0:
                new_achievements.append(ach_id)
    
    cursor.execute('SELECT value FROM records WHERE record_type = ?', ('fastest_time',))
    current_fastest = cursor.fetchone()['value']
    if time_seconds < current_fastest and time_seconds > 0:
        cursor.execute('''
            UPDATE records SET value = ?, game_id = ?, achieved_at = CURRENT_TIMESTAMP
            WHERE record_type = ?
        ''', (time_seconds, game_id, 'fastest_time'))
    
    cursor.execute('SELECT value FROM records WHERE record_type = ?', ('min_steps',))
    current_min = cursor.fetchone()['value']
    if game['steps'] < current_min:
        cursor.execute('''
            UPDATE records SET value = ?, game_id = ?, achieved_at = CURRENT_TIMESTAMP
            WHERE record_type = ?
        ''', (game['steps'], game_id, 'min_steps'))
    
    cursor.execute('''
        UPDATE games 
        SET game_status = 'completed', time_seconds = ?
        WHERE game_id = ?
    ''', (time_seconds, game_id))
    
    conn.commit()
    
    new_achievements_details = []
    if new_achievements:
        placeholders = ','.join(['?' for _ in new_achievements])
        cursor.execute(f'''
            SELECT achievement_id, name, description, icon FROM achievements 
            WHERE achievement_id IN ({placeholders})
        ''', new_achievements)
        new_achievements_details = [dict(row) for row in cursor.fetchall()]
    
    conn.close()
    
    return jsonify({
        'success': True,
        'score': score,
        'new_achievements': new_achievements_details
    })

@app.route('/api/game/<game_id>/answers', methods=['GET'])
def get_game_answers(game_id):
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT * FROM game_answers 
        WHERE game_id = ? 
        ORDER BY created_at
    ''', (game_id,))
    
    answers = cursor.fetchall()
    conn.close()
    
    return jsonify([
        {
            'question': ans['question'],
            'user_answer': ans['user_answer'],
            'correct_answer': ans['correct_answer'],
            'is_correct': ans['is_correct']
        }
        for ans in answers
    ])

@app.route('/api/history', methods=['GET'])
def get_history():
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT * FROM game_history 
        ORDER BY completed_at DESC
    ''')
    
    history = cursor.fetchall()
    conn.close()
    
    return jsonify([
        {
            'id': h['id'],
            'game_id': h['game_id'],
            'score': h['score'],
            'steps': h['steps'],
            'optimal_steps': h['optimal_steps'],
            'time_seconds': h['time_seconds'],
            'difficulty': h['difficulty'],
            'wrong_answers': h['wrong_answers'],
            'completed_at': h['completed_at']
        }
        for h in history
    ])

@app.route('/api/achievements', methods=['GET'])
def get_achievements():
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('SELECT * FROM achievements')
    all_achievements = [dict(row) for row in cursor.fetchall()]
    
    cursor.execute('SELECT achievement_id FROM player_achievements')
    unlocked = set(row['achievement_id'] for row in cursor.fetchall())
    
    cursor.execute('SELECT * FROM records')
    records = {row['record_type']: dict(row) for row in cursor.fetchall()}
    
    conn.close()
    
    for ach in all_achievements:
        ach['unlocked'] = ach['achievement_id'] in unlocked
    
    return jsonify({
        'achievements': all_achievements,
        'records': {
            'fastest_time': records.get('fastest_time', {}).get('value', 0),
            'min_steps': records.get('min_steps', {}).get('value', 0),
            'total_games': records.get('total_games', {}).get('value', 0)
        }
    })

@app.route('/api/history', methods=['DELETE'])
def clear_history():
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute('DELETE FROM game_history')
    cursor.execute('DELETE FROM game_answers')
    cursor.execute('DELETE FROM games')
    cursor.execute('DELETE FROM player_achievements')
    cursor.execute('DELETE FROM records')
    
    cursor.execute('''
        INSERT OR IGNORE INTO records (record_type, value) VALUES ('fastest_time', 999999)
    ''')
    cursor.execute('''
        INSERT OR IGNORE INTO records (record_type, value) VALUES ('min_steps', 999999)
    ''')
    cursor.execute('''
        INSERT OR IGNORE INTO records (record_type, value) VALUES ('total_games', 0)
    ''')
    
    conn.commit()
    conn.close()
    
    return jsonify({'success': True})

if __name__ == '__main__':
    init_db()
    app.run(debug=True, port=5000)
