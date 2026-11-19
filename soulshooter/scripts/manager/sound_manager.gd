extends Node
## Procedural audio manager using AudioStreamPlayer + Oscillators

var audio_context: AudioStreamPlayer
var current_sounds: Dictionary = {}

func _ready() -> void:
	audio_context = AudioStreamPlayer.new()
	add_child(audio_context)

func play(sound_name: String) -> void:
	# Procedural sound generation using tone + envelope
	match sound_name:
		"jump":
			play_tone(300, 0.1, "sine", 0.08)
		"dash":
			play_tone(500, 0.1, "sine", 0.1)
		"block":
			play_tone(150, 0.05, "triangle", 0.1)
		"parry":
			play_tone(800, 0.15, "sine", 0.2)
			play_tone(1200, 0.1, "sine", 0.15)
		"pickup":
			play_tone(600, 0.1, "sine", 0.1)
			play_tone(800, 0.1, "sine", 0.1)
		"hurt":
			play_tone(100, 0.2, "sawtooth", 0.2)
		"death":
			play_tone(80, 0.5, "sawtooth", 0.25)
		"enemy_death":
			play_tone(150, 0.15, "square", 0.12)
			play_tone(100, 0.2, "square", 0.1)
		"beep":
			play_tone(200, 0.1, "square", 0.1)
		"explosion":
			play_tone(60, 0.4, "sawtooth", 0.3)
			play_tone(40, 0.6, "square", 0.2)
		"empty":
			play_tone(100, 0.1, "square", 0.1)
		"shoot_pistol":
			play_tone(400, 0.1, "square", 0.1)
		"shoot_smg":
			play_tone(300, 0.05, "square", 0.08)
		"shoot_shotgun":
			play_tone(100, 0.2, "sawtooth", 0.2)
			play_tone(80, 0.3, "square", 0.15)
		"hit":
			play_tone(200, 0.1, "sawtooth", 0.15)

func play_tone(freq: float, duration: float, type: String, volume: float) -> void:
	# Create a simple audio buffer for the tone
	var sample_rate := 44100
	var samples := int(sample_rate * duration)
	var buffer := AudioStreamWAV.new()
	buffer.mix_rate = sample_rate
	buffer.format = AudioStreamWAV.FORMAT_8BIT
	var data: PackedByteArray = PackedByteArray()
	
	var wave_type := 0 if type == "sine" else (1 if type == "square" else (2 if type == "sawtooth" else 3))
	
	for i in samples:
		var t := float(i) / sample_rate
		var envelope := 1.0 - (float(i) / samples)  # Linear decay
		var sample_val: float
		
		match wave_type:
			0:  # Sine
				sample_val = sin(freq * TAU * t)
			1:  # Square
				sample_val = 1.0 if sin(freq * TAU * t) > 0 else -1.0
			2:  # Sawtooth
				sample_val = 2.0 * (t * freq - floor(0.5 + t * freq)) 
			3:  # Triangle
				sample_val = 2.0 * abs(2.0 * (t * freq - floor(0.5 + t * freq))) - 1.0
		
		sample_val *= envelope * volume * 127
		sample_val = clamp(sample_val, -128, 127)
		data.append(int(sample_val + 128))
	
	buffer.data = data
	
	var player := AudioStreamPlayer.new()
	add_child(player)
	player.stream = buffer
	player.play()
	player.call_deferred("queue_free")
