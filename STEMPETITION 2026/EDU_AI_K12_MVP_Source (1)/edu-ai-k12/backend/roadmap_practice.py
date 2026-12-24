"""Deterministic Pythagore practice when AI generation cannot be verified."""
import random


def pythagore_practice(objective: str, practice_context: str):
    if objective == 'triangle-sides':
        right, acute, other = random.sample('ABCDEFGHKLMNPQXYZ',3)
        hypotenuse, adjacent, opposite = acute+other, right+acute, right+other
        choices = [hypotenuse, adjacent, opposite, 'Không thể xác định']
        random.shuffle(choices)
        card = {
            'topic':'Toán · Cạnh của tam giác vuông',
            'question':f'Tam giác {right}{acute}{other} vuông tại {right}. Xét góc {acute}, cạnh nào là cạnh đối?',
            'options':choices,'correct':'ABCD'[choices.index(opposite)],
            'explanation':f'Cạnh {hypotenuse} đối diện góc vuông nên là cạnh huyền. Xét góc {acute}, cạnh góc vuông {adjacent} đi qua đỉnh {acute} là cạnh kề, còn {opposite} không đi qua đỉnh đó nên là cạnh đối.',
            'followUp':f'Nếu xét góc {other} thì cạnh {opposite} có vai trò gì?',
        }
    elif objective == 'theorem':
        a,b = random.choice([(3,4),(5,12),(6,8),(7,24),(8,15),(9,12),(12,16)])
        answer = a*a+b*b
        card = {
            'type':'short_answer','topic':'Toán · Định lí Pythagore',
            'question':f'Tam giác vuông có hai cạnh góc vuông dài {a} cm và {b} cm. Bình phương độ dài cạnh huyền bằng bao nhiêu cm²? Chỉ nhập số.',
            'correct':str(answer),'alternatives':[],'answerKind':'number',
            'explanation':f'Theo định lí Pythagore, bình phương cạnh huyền bằng {a}² + {b}² = {a*a} + {b*b} = {answer} cm².',
            'followUp':'Cần xác định cạnh nào trước khi viết hệ thức Pythagore?',
        }
    elif objective == 'squares':
        a,b = random.choice([(2,5),(3,4),(4,7),(5,12),(6,8),(8,15),(9,12)])
        area_a, area_b = a*a,b*b
        answer = area_a+area_b
        card = {
            'type':'short_answer','topic':'Toán · Diện tích và định lí Pythagore',
            'question':f'Hai hình vuông dựng trên hai cạnh góc vuông có diện tích {area_a} cm² và {area_b} cm². Hình vuông dựng trên cạnh huyền có diện tích bao nhiêu cm²? Chỉ nhập số.',
            'correct':str(answer),'alternatives':[],'answerKind':'number',
            'explanation':f'Theo định lí Pythagore, diện tích hình vuông cạnh huyền bằng tổng diện tích hai hình vuông cạnh góc vuông: {area_a} + {area_b} = {answer} cm².',
            'followUp':'Vì sao diện tích các hình vuông được cộng trong định lí Pythagore?',
        }
    elif objective == 'hypotenuse':
        triples = [(3,4,5),(8,15,17),(10,24,26),(15,20,25),(20,21,29),(9,40,41),(12,35,37),(16,63,65)]
        candidates = [(a,b,c) for a,b,c in triples if
            f'{a} cm và {b} cm' not in practice_context]
        a,b,c = random.choice(candidates or triples)
        card = {
            'type':'short_answer','topic':'Toán · Tính độ dài cạnh huyền',
            'question':f'Một tam giác vuông có hai cạnh góc vuông dài {a} cm và {b} cm. Tính độ dài cạnh huyền theo cm. Chỉ nhập số.',
            'correct':str(c),'alternatives':[],'answerKind':'number',
            'explanation':f'Theo định lí Pythagore, c² = {a}² + {b}² = {a*a} + {b*b} = {c*c}. Vì c là độ dài dương nên c = √{c*c} = {c} cm.',
            'followUp':'Vì sao phải lấy căn bậc hai sau khi cộng hai bình phương?',
        }
    elif objective == 'leg':
        triples = [(3,4,5),(6,8,10),(8,15,17),(10,24,26),(15,20,25),(20,21,29),(12,35,37)]
        variants = triples + [(b,a,c) for a,b,c in triples]
        candidates = [(a,b,c) for a,b,c in variants if
            f'{c} cm và một cạnh góc vuông dài {a} cm' not in practice_context]
        a,b,c = random.choice(candidates or variants)
        card = {
            'type':'short_answer','topic':'Toán · Tính độ dài cạnh góc vuông',
            'question':f'Tam giác vuông có cạnh huyền dài {c} cm và một cạnh góc vuông dài {a} cm. Tính cạnh góc vuông còn lại theo cm. Chỉ nhập số.',
            'correct':str(b),'alternatives':[],'answerKind':'number',
            'explanation':f'Bình phương cạnh góc vuông cần tìm là {c}² − {a}² = {c*c} − {a*a} = {b*b}. Độ dài bằng √{b*b} = {b} cm.',
            'followUp':'Vì sao phải lấy bình phương cạnh huyền trừ bình phương cạnh góc vuông đã biết?',
        }
    elif objective == 'triples':
        triples = [(3,4,5),(5,12,13),(8,15,17),(7,24,25),(20,21,29),(12,35,37)]
        a,b,c = random.choice(triples)
        k = random.choice([2,3,4])
        a,b,c = a*k,b*k,c*k
        proposed = c + random.choice([0,0,1])
        numbers = [a,b,proposed]
        random.shuffle(numbers)
        correct = a*a+b*b == proposed*proposed
        card = {
            'type':'true_false','topic':'Toán · Bộ ba Pythagore',
            'question':f'Ba số {numbers[0]}, {numbers[1]}, {numbers[2]} tạo thành một bộ ba Pythagore.',
            'correct':'true' if correct else 'false',
            'explanation':f'Số lớn nhất là {proposed}. Ta có {a}² + {b}² = {a*a+b*b}, còn {proposed}² = {proposed*proposed}. Hai vế ' + ('bằng nhau nên đây là bộ ba Pythagore.' if correct else 'khác nhau nên đây không phải bộ ba Pythagore.'),
            'followUp':'Vì sao phải xác định số lớn nhất trước khi kiểm tra?',
        }
    elif objective == 'converse':
        a,b,c = random.choice([(3,4,5),(5,12,13),(7,24,25),(8,15,17),(12,35,37)])
        case = random.choice(['right','nonright','invalid'])
        if case == 'nonright':
            c = c+1
        elif case == 'invalid':
            c = a+b
        choices = ['Tam giác vuông','Tam giác không vuông','Không tạo thành tam giác','Chưa đủ dữ kiện']
        decision = {'right':'A','nonright':'B','invalid':'C'}[case]
        explanation = (f'{a} + {b} = {c}, nên không thỏa mãn bất đẳng thức tam giác.' if case == 'invalid' else
            f'{a} + {b} > {c}, nên ba cạnh tạo thành một tam giác. {a}² + {b}² = {a*a+b*b}, còn {c}² = {c*c}. ' +
            ('Hai giá trị bằng nhau nên theo định lí Pythagore đảo, tam giác vuông.' if case == 'right' else 'Hai giá trị khác nhau nên tam giác không vuông.'))
        card = {
            'topic':'Toán · Định lí Pythagore đảo',
            'question':f'Cho ba đoạn thẳng dài {a} cm, {b} cm và {c} cm. Kết luận nào đúng?',
            'options':choices,'correct':decision,'explanation':explanation,
            'followUp':'Vì sao cần kiểm tra điều kiện tạo thành tam giác trước khi so sánh hai bình phương?',
        }
    elif objective == 'geometry':
        triples = [(5,12,13),(9,12,15),(8,15,17),(12,16,20),(10,24,26),(20,21,29)]
        candidates = [(a,b,c) for a,b,c in triples if
            f'AB = {a} cm, AC = {c} cm' not in practice_context]
        a,b,c = random.choice(candidates or triples)
        scale = 70/max(a,b)
        right, top = 15+a*scale, 80-b*scale
        card = {
            'type':'short_answer','topic':'Toán · Luyện tập hình học',
            'question':f'Hình chữ nhật ABCD có AB = {a} cm, AC = {c} cm. Tính chu vi hình chữ nhật theo cm. Chỉ nhập số.',
            'correct':str(2*(a+b)),'alternatives':[],'answerKind':'number',
            'explanation':f'Tam giác ABC vuông tại B nên BC² = AC² − AB² = {c*c} − {a*a} = {b*b}. Suy ra BC = {b} cm. Chu vi bằng 2 × ({a} + {b}) = {2*(a+b)} cm.',
            'followUp':'Cần tìm đoạn thẳng nào trước khi tính chu vi?',
            'figure':{
                'kind':'diagram','caption':'Hình chữ nhật ABCD và đường chéo AC.',
                'points':[{'id':'A','x':15,'y':80,'label':'A'},{'id':'B','x':right,'y':80,'label':'B'},{'id':'C','x':right,'y':top,'label':'C'},{'id':'D','x':15,'y':top,'label':'D'}],
                'segments':[{'from':'A','to':'B','label':f'{a} cm'},{'from':'B','to':'C'},{'from':'C','to':'D'},{'from':'D','to':'A'},{'from':'A','to':'C','label':f'{c} cm'}],
                'rightAngles':[{'vertex':'B','from':'A','to':'C'}],
            },
        }
    elif objective == 'real-world':
        dimensions = [(30,40,50),(48,64,80),(60,80,100),(72,96,120),(45,60,75)]
        a,b,c = random.choice(dimensions)
        card = {
            'type':'short_answer','topic':'Toán · Bài toán thực tế',
            'question':f'Một khu sân sinh hoạt hình chữ nhật rộng {a} m và dài {b} m. Một người đi từ một góc tới góc đối diện theo đường chéo thay cho đi dọc hai cạnh liền kề. Người đó tiết kiệm bao nhiêu mét? Chỉ nhập số.',
            'correct':str(a+b-c),'alternatives':[],'answerKind':'number',
            'explanation':f'Đường chéo là cạnh huyền của tam giác vuông, dài √({a*a} + {b*b}) = {c} m. Đi dọc hai cạnh mất {a+b} m, nên đường chéo ngắn hơn {a+b} − {c} = {a+b-c} m.',
            'followUp':'Vì sao cần tính đường chéo trước khi tìm phần quãng đường tiết kiệm?',
        }
    elif objective == 'review':
        a,b,c = random.choice([(3,4,5),(8,15,17),(12,16,20),(9,40,41),(20,21,29)])
        card = {
            'type':'short_answer','topic':'Toán · Ôn tập Pythagore',
            'question':f'Hình chữ nhật rộng {a} cm, đường chéo dài {c} cm. Tính diện tích hình chữ nhật theo cm². Chỉ nhập số.',
            'correct':str(a*b),'alternatives':[],'answerKind':'number',
            'explanation':f'Độ dài cạnh còn lại bằng √({c*c} − {a*a}) = {b} cm. Diện tích hình chữ nhật bằng {a} × {b} = {a*b} cm².',
            'followUp':'Cần xác định tam giác vuông và cạnh chưa biết như thế nào?',
        }
    elif objective == 'assessment':
        a,b,c = random.choice([(5,12,13),(8,15,17),(7,24,25),(12,16,20),(20,21,29)])
        card = {
            'type':'short_answer','topic':'Toán · Kiểm tra tổng hợp Pythagore',
            'question':f'Tam giác ABC cân tại A, hai cạnh bên dài {c} cm, đáy BC dài {2*a} cm. Đường cao từ A đi qua trung điểm BC. Tính diện tích ABC theo cm². Chỉ nhập số.',
            'correct':str(a*b),'alternatives':[],'answerKind':'number',
            'explanation':f'Nửa đáy dài {a} cm. Đường cao dài √({c*c} − {a*a}) = {b} cm. Diện tích ABC bằng {2*a} × {b} ÷ 2 = {a*b} cm².',
            'followUp':'Có thể kiểm tra độ dài đường cao bằng định lí Pythagore như thế nào?',
        }
    else:
        candidates = [angle for angle in range(20,71) if angle != 45 and
            f'góc A = {angle}° và góc B = {90-angle}°' not in practice_context]
        angle = random.choice(candidates or [35])
        card = {
            'type':'short_answer', 'topic':'Toán · Tam giác vuông',
            'question':f'Tam giác ABC có góc A = {angle}° và góc B = {90-angle}°. Tính góc C theo độ. Chỉ nhập số.',
            'correct':'90', 'alternatives':[], 'answerKind':'number',
            'explanation':f'Tổng ba góc của tam giác là 180°. Góc C = 180° − {angle}° − {90-angle}° = 90°. Vậy tam giác ABC vuông tại C.',
            'followUp':'Vì sao có thể kết luận tam giác ABC vuông tại C?',
        }
    return card
