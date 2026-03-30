# ServLink Core Infrastructure Provisioning
provider "aws" {
  region = "us-east-1"
}

# 1. Dedicated Virtual Private Cloud (VPC)
resource "aws_vpc" "servlink_vpc" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name = "servlink-production-vpc"
  }
}

# 2. Public Subnets across multiple Availability Zones for High Availability
resource "aws_subnet" "public_subnet_1" {
  vpc_id                  = aws_vpc.servlink_vpc.id
  cidr_block              = "10.0.1.0/24"
  availability_zone       = "us-east-1a"
  map_public_ip_on_launch = true
}

resource "aws_subnet" "public_subnet_2" {
  vpc_id                  = aws_vpc.servlink_vpc.id
  cidr_block              = "10.0.2.0/24"
  availability_zone       = "us-east-1b"
  map_public_ip_on_launch = true
}

# 3. Application Load Balancer (ALB) Configuration
resource "aws_lb" "servlink_alb" {
  name               = "servlink-production-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb_sg.id]
  subnets            = [aws_subnet.public_subnet_1.id, aws_subnet.public_subnet_2.id]

  enable_deletion_protection = true
}

# 4. Target Group for ECS Fargate APIs
resource "aws_lb_target_group" "api_tg" {
  name        = "servlink-api-target-group"
  port        = 5000
  protocol    = "HTTP"
  vpc_id      = aws_vpc.servlink_vpc.id
  target_type = "ip"

  # ECS Health Checks
  health_check {
    healthy_threshold   = 3
    unhealthy_threshold = 3
    timeout             = 5
    interval            = 30
    path                = "/api/health" # We will need to ensure this route exists
    matcher             = "200"
  }
}

# 5. Security Guardrails
resource "aws_security_group" "alb_sg" {
  name        = "servlink-alb-sg"
  description = "Allows incoming public traffic"
  vpc_id      = aws_vpc.servlink_vpc.id

  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}
