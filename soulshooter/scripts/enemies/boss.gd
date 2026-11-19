extends CharacterBody2D
## Boss enemy with multi-phase combat

enum BossPhase { PHASE_1, PHASE_2, PHASE_3 }

const MAX_HP := 500.0

var hp: float
var max_hp: float
var damage: float
var speed: float
var size: float
var color: Color

var facing := -1.0
var grounded := false
var dead := false
var phase := BossPhase.PHASE_1
var stun_timer := 0.0
var hit_flash := 0.0
var invincible := 0.0
var attack_cooldown := 0.0
var state := "idle"
var state_timer := 0.0

func _ready() -> void:
	max_hp = MAX_HP * 3  # 3 phases worth
	hp = max_hp
	damage = 30.0
	speed = 100.0
	size = 64.0
	color = Color("#ff0000")
	add_to_group("enemies")

func _physics_process(delta: float) -> void:
	if dead:
		return
	
	invincible = maxf(invincible - delta, 0)
	stun_timer = maxf(stun_timer - delta, 0)
	hit_flash = maxf(hit_flash - delta, 0)
	
	# Phase check
	var hp_percent := hp / max_hp
	if hp_percent < 0.33:
		phase = BossPhase.PHASE_3
	elif hp_percent < 0.66:
		phase = BossPhase.PHASE_2
	
	if stun_timer <= 0:
		ai_update(delta)
	
	velocity.y += 1800 * delta
	if velocity.y > 800:
		velocity.y = 800
	
	move_and_slide()
	grounded = is_on_floor()
	
	position.x = clamp(position.x, size/2, get_viewport_rect().size.x - size/2)

func ai_update(delta: float) -> void:
	var player = get_tree().get_first_node_in_group("player")
	if not player or player.state == player.State.DEAD:
		velocity.x *= 0.9
		return
	
	var dx := player.global_position.x - global_position.x
	var dy := player.global_position.y - global_position.y
	var dist := Vector2(dx, dy).length()
	
	facing = 1.0 if dx > 0 else -1.0
	
	attack_cooldown -= delta
	state_timer -= delta
	
	if state == "idle":
		velocity.x *= 0.9
		if attack_cooldown <= 0:
			var attacks := ["shoot", "charge", "slam"]
			if phase >= BossPhase.PHASE_2:
				attacks.append("summon")
			if phase >= BossPhase.PHASE_3:
				attacks.append("barrage")
			state = attacks[randi() % attacks.size()]
			state_timer = 0.5 if state != "charge" else 0.8
			attack_cooldown = 2.0 - phase * 0.3
	
	elif state == "shoot":
		velocity.x = 0
		var bullet_count := 2 + phase
		for i in bullet_count:
			var angle := global_position.angle_to_point(player.global_position) + (i - bullet_count/2) * 0.3
			var bullet: Bullet = preload("res://scenes/weapons/bullet.tscn").instantiate()
			bullet.setup(Vector2(cos(angle), sin(angle)) * 350, damage * 0.7, Color("#ff0000"), false)
			get_parent().add_child(bullet)
			bullet.global_position = global_position + Vector2(0, -20)
		SoundManager.play("shoot_smg")
		state = "idle"
	
	elif state == "charge":
		velocity.x = facing * speed * 3
		if state_timer <= 0:
			state = "idle"
	
	elif state == "slam":
		if grounded and state_timer <= 0:
			ScreenShake.shake(0.3, 10)
			emit_signal("slam_attack")
			var player_pos := player.global_position
			if abs(player_pos.x - global_position.x) < 150:
				player.take_damage(damage)
			state = "idle"
	
	elif state == "summon":
		if state_timer <= 0:
			var enemy: CharacterBody2D = preload("res://scenes/enemies/enemy.tscn").instantiate()
			enemy.enemy_type = enemy.EnemyType.GRUNT
			enemy.setup_type()
			get_parent().add_child(enemy)
			enemy.global_position = global_position + Vector2(-100, 0)
			
			enemy = preload("res://scenes/enemies/enemy.tscn").instantiate()
			enemy.enemy_type = enemy.EnemyType.GRUNT
			enemy.setup_type()
			get_parent().add_child(enemy)
			enemy.global_position = global_position + Vector2(100, 0)
			
			state = "idle"
	
	elif state == "barrage":
		velocity.x = 0
		for i in 8:
			var angle := (i / 8.0) * TAU + Time.get_ticks_msec() * 0.002
			var bullet: Bullet = preload("res://scenes/weapons/bullet.tscn").instantiate()
			bullet.setup(Vector2(cos(angle), sin(angle)) * 250, damage * 0.5, Color("#ff4444"), false)
			get_parent().add_child(bullet)
			bullet.global_position = global_position
		SoundManager.play("shoot_shotgun")
		state = "idle"

func take_damage(amount: float) -> void:
	if invincible > 0:
		return
	
	hp -= amount
	hit_flash = 0.15
	stun_timer = 0.05
	
	emit_signal("damage_taken", amount)
	
	if hp <= 0:
		die()

func die() -> void:
	dead = true
	SoundManager.play("death")
	emit_signal("boss_defeated")
	queue_free()

signal damage_taken(amount: float)
signal slam_attack
signal boss_defeated
