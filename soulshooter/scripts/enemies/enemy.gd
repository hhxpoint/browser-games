extends CharacterBody2D
## Base enemy class with AI behavior

enum EnemyType { GRUNT, SHOOTER, RUSHER, HEAVY }

@export var enemy_type: EnemyType = EnemyType.GRUNT

var max_hp: float
var hp: float
var damage: float
var speed: float
var shoot_rate: float
var size: float
var color: Color

var facing := -1.0
var grounded := false
var dead := false
var stun_timer := 0.0
var blinded := 0.0
var hit_flash := 0.0
var knockback := 0.0
var shoot_cooldown := 0.0

# AI state
var ai_state := "idle"
var state_timer := 0.0

func _ready() -> void:
	setup_type()
	add_to_group("enemies")

func setup_type() -> void:
	match enemy_type:
		EnemyType.GRUNT:
			max_hp = 30.0
			damage = 10.0
			speed = 120.0
			size = 24.0
			color = Color("#ff6666")
		EnemyType.SHOOTER:
			max_hp = 25.0
			damage = 8.0
			speed = 80.0
			size = 20.0
			shoot_rate = 1.5
			color = Color("#ffaa00")
		EnemyType.RUSHER:
			max_hp = 40.0
			damage = 20.0
			speed = 250.0
			size = 28.0
			color = Color("#ff00ff")
		EnemyType.HEAVY:
			max_hp = 120.0
			damage = 25.0
			speed = 60.0
			size = 40.0
			color = Color("#aa4444")
	
	hp = max_hp

func _physics_process(delta: float) -> void:
	if dead:
		return
	
	stun_timer = maxf(stun_timer - delta, 0)
	hit_flash = maxf(hit_flash - delta, 0)
	blinded = maxf(blinded - delta, 0)
	
	if knockback > 0:
		velocity.x += knockback * delta * 500
		knockback -= delta * 3
	
	if stun_timer <= 0 and blinded <= 0:
		ai_update(delta)
	
	if not dead:
		velocity.y += 1800 * delta
		if velocity.y > 800:
			velocity.y = 800
		
		move_and_slide()
		grounded = is_on_floor()
		
		# Screen bounds
		position.x = clamp(position.x, size/2, get_viewport_rect().size.x - size/2)

func ai_update(delta: float) -> void:
	var player = get_tree().get_first_node_in_group("player")
	if not player or player.state == player.State.DEAD:
		return
	
	var dx := player.global_position.x - global_position.x
	var dy := player.global_position.y - global_position.y
	var dist := Vector2(dx, dy).length()
	
	facing = 1.0 if dx > 0 else -1.0
	
	match enemy_type:
		EnemyType.GRUNT:
			grunt_ai(player, dist, delta)
		EnemyType.SHOOTER:
			shooter_ai(player, dist, dx, delta)
		EnemyType.RUSHER:
			rusher_ai(player, dist, delta)
		EnemyType.HEAVY:
			heavy_ai(player, dist, delta)

func grunt_ai(player: CharacterBody2D, dist: float, delta: float) -> void:
	if dist > 40:
		velocity.x = facing * speed
	else:
		velocity.x *= 0.8
		if randf() < 0.03:
			attack_player(player)

func shooter_ai(player: CharacterBody2D, dist: float, dx: float, delta: float) -> void:
	if dist < 300:
		velocity.x = -facing * speed
	elif dist > 400:
		velocity.x = facing * speed * 0.5
	else:
		velocity.x *= 0.9
	
	shoot_cooldown -= delta
	if shoot_cooldown <= 0 and dist < 500:
		shoot_cooldown = shoot_rate
		shoot_at_player(player)

func rusher_ai(player: CharacterBody2D, dist: float, delta: float) -> void:
	if dist > 50:
		velocity.x = facing * speed
	else:
		velocity.x = 0
		if randf() < 0.03:
			attack_player(player)

func heavy_ai(player: CharacterBody2D, dist: float, delta: float) -> void:
	if dist > 60:
		velocity.x = facing * speed
	else:
		velocity.x *= 0.8
		if randf() < 0.02:
			attack_player(player)

func attack_player(player: CharacterBody2D) -> void:
	if player.state != player.State.DEAD:
		player.take_damage(damage)

func shoot_at_player(player: CharacterBody2D) -> void:
	var bullet: Bullet = preload("res://scenes/weapons/bullet.tscn").instantiate()
	var dir := global_position.direction_to(player.global_position)
	dir.y += (randf() - 0.5) * 0.1
	bullet.setup(dir * 400, damage, Color("#ff4444"), false)
	get_parent().add_child(bullet)
	bullet.global_position = global_position + Vector2(facing * size/2, -10)
	SoundManager.play("shoot_pistol")

func take_damage(amount: float) -> void:
	hp -= amount
	hit_flash = 0.1
	stun_timer = 0.1
	
	emit_signal("damage_taken", amount)
	
	if hp <= 0:
		die()

func take_damage_at(pos: Vector2, range: float, amount: float) -> void:
	var dist := global_position.distance_to(pos)
	if dist < range + size/2:
		take_damage(amount)

func blind(duration: float) -> void:
	blinded = duration

func stun(duration: float) -> void:
	stun_timer = duration

func die() -> void:
	dead = true
	SoundManager.play("enemy_death")
	emit_signal("died")
	
	# Drop loot
	if randf() < 0.3:
		spawn_pickup("ammo")
	if randf() < 0.15:
		spawn_pickup("health")
	
	queue_free()

func spawn_pickup(type: String) -> void:
	var pickup: Area2D = preload("res://scenes/level/pickup.tscn").instantiate()
	get_parent().add_child(pickup)
	pickup.global_position = global_position + Vector2(randf_range(-15, 15), -20)
	pickup.setup(type)

signal damage_taken(amount: float)
signal died
